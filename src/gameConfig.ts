/**
 * 星芽茶屋 — 核心數值與規則設定檔
 * 欲調整平衡、月相效果、節點出現機率、茶飲配方或永久升級，只需修改下方 GAME_CONFIG。
 */

export type MoonPhaseId = 'new_moon' | 'crescent_moon' | 'full_moon';
export type LeafId = 'star_sprout' | 'mist_leaf' | 'moon_bud';
export type NodeType =
  | 'safe_harvest'
  | 'risky_sprout'
  | 'mist_spirit'
  | 'dew_spring'
  | 'rest_point'
  | 'ancient_tree';
export type TabId = 'yard' | 'explore' | 'teahouse' | 'skilltree' | 'codex';
export type TeapotId = 'clay_pot' | 'celadon_pot' | 'star_gold_pot';
export type IncenseId = 'bamboo_censer' | 'pine_censer' | 'moon_jade_censer';
export type DecorationId =
  | 'moon_scroll_art'
  | 'plum_vase'
  | 'star_folding_screen'
  | 'wind_chime_arch'
  | 'fox_statue'
  | 'bamboo_fountain';
export type SkillLeafStyle = 'emerald_sprout' | 'celadon_willow' | 'gold_ginkgo' | 'moon_blossom' | 'star_lotus';
export type GuestId = 'chen_yan' | 'su_ying' | 'gu_he' | 'mist_traveler';
export type GuestMood = 'calm' | 'curious' | 'moved' | 'wary';
export type MoonEventId = 'new_moon_veil' | 'crescent_dew' | 'full_moon_tide' | 'spirit_lantern_omen';
export type UpgradeId =
  | 'bigger_satchel'
  | 'calm_incense'
  | 'ancient_recipe_book'
  | 'moonlit_nursery'
  | 'stardust_lantern';

export interface MoonPhaseConfig {
  id: MoonPhaseId;
  name: string;
  effectSummary: string;
  description: string;
  yardBonusLeaf: number;
  dewRegenBonus: number;
  exploreMiasmaMultiplier: number;
  exploreRareWeightBonus: number;
  exploreStardustBonus: number;
  teaCoinMultiplier: number;
  teaStardustMultiplier: number;
}

export interface ResourceMeta {
  id: LeafId | 'dew' | 'coins' | 'stardust';
  name: string;
  shortDesc: string;
}

export interface NodeConfig {
  type: NodeType;
  title: string;
  subtitle: string;
  riskLabel: '平穩' | '微險' | '奇遇' | '休憩';
  /** 基礎權重（數值越高，越容易在霧林中出現） */
  weight: number;
  /** 最早可出現的步數（1~5） */
  minStep: number;
  staminaDelta: number;
  miasmaDelta: number;
  dewDelta: number;
  stardustRange: [number, number];
  loot: Partial<Record<LeafId, number>>;
  outcomeText: string;
}

export interface SpiritChoiceConfig {
  id: 'offer_dew' | 'walk_past';
  label: string;
  dewCost: number;
  detail: string;
}

export interface RecipeConfig {
  id: string;
  name: string;
  description: string;
  ingredients: Partial<Record<LeafId | 'dew', number>>;
  baseCoins: number;
  baseStardust: number;
  /** 選填：與指定月相產生聯動加成 */
  affinityMoon?: MoonPhaseId;
  affinityCoinMultiplier?: number;
  affinityStardustMultiplier?: number;
  affinityLabel?: string;
  /** 選填：需要哪個永久升級解鎖 */
  requiresUpgrade?: UpgradeId;
}

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  description: string;
  currency: 'coins' | 'stardust';
  maxLevel: number;
  /** 每升一級的費用陣列（長度需等於 maxLevel） */
  costs: number[];
  effectLabel: (level: number) => string;
}

export const GAME_CONFIG = {
  /** 存檔結構版本號（v3 新增器具槽位、慢速輔助模式、常客好感與星芽樹） */
  SAVE_SCHEMA_VERSION: 3,
  SAVE_STORAGE_KEY: 'star_sprout_teahouse_save_v1',

  /** 初始資源與基礎體質 */
  STARTING: {
    coins: 28,
    stardust: 6,
    dew: 6,
    leaves: {
      star_sprout: 3,
      mist_leaf: 1,
      moon_bud: 0,
    } as Record<LeafId, number>,
    yardPlotCount: 4,
    plotGrowthRequired: 2,
    baseSatchelLimit: 6,
    baseStaminaMax: 100,
    baseMiasmaMax: 100,
    morningDewPerCycle: 3,
  },

  /** 霧林採集規則 */
  EXPEDITION: {
    totalSteps: 5,
    choicesPerStep: 3,
    /** 撤退保底星塵：基礎值 + 每前進 1 步增加 */
    retreatBaseStardust: 3,
    retreatStardustPerStep: 1,
    /** 撤退時可保留採集茶葉的比例（無條件進位） */
    retreatLootKeepRatio: 0.5,
  },

  /** 沏茶小玩法參數與完成度倍率區間 */
  BREWING_MINIGAME: {
    /** (a) 控溫定格條：單趟約 4 秒、目標區間寬度約 25%、滿分 50 */
    tempMaxScore: 50,
    tempOneWayMs: 4000,
    tempTargetStart: 0.52,
    tempTargetEnd: 0.77,
    tempGraceRange: 0.32,

    /** (b) 3 次注水光圈對齊：週期約 2.1 秒、附緩衝判定、滿分 50 */
    pourCount: 3,
    pourMaxScore: 50,
    pourCycleMs: 2100,
    pourTargetRatio: 0.56,
    pourMinRatio: 0.24,
    pourMaxRatio: 1.0,
    pourPerfectTol: 0.11,
    pourGraceRange: 0.42,

    /** 慢速／輔助模式加成 */
    assistSpeedMultiplier: 0.62,
    assistTempWidthBonus: 0.08,
    assistPourTolBonus: 0.06,

    /** 略過小遊戲（快速沖泡）時的預設完成度 */
    quickBrewScore: 65,

    /** 完成度區間 -> 茶資倍率與顧客反應（由高至低匹配） */
    TIERS: [
      {
        minScore: 90,
        id: 'master',
        label: '極品火候',
        multiplier: 1.2,
        bonusStardust: 2,
        guestMood: 'moved' as const,
        commentPrefix: '「這一盞火候竟如此絕妙！」',
      },
      {
        minScore: 75,
        id: 'balanced',
        label: '溫潤得宜',
        multiplier: 1.0,
        bonusStardust: 0,
        guestMood: 'calm' as const,
        commentPrefix: '「茶溫恰到好處，清香醇順。」',
      },
      {
        minScore: 55,
        id: 'light',
        label: '微澀偏淡',
        multiplier: 0.8,
        bonusStardust: 0,
        guestMood: 'curious' as const,
        commentPrefix: '「風味略淡了些，但仍暖心。」',
      },
      {
        minScore: 0,
        id: 'rough',
        label: '略失火候',
        multiplier: 0.6,
        bonusStardust: 0,
        guestMood: 'wary' as const,
        commentPrefix: '「水溫似乎偏了點，下回再試吧。」',
      },
    ],
  },

  /** 月相輪迴表（順序即為循環順序：新月 -> 弦月 -> 滿月） */
  MOON_PHASES: [
    {
      id: 'new_moon',
      name: '新月',
      effectSummary: '瘴氣減緩 · 霧光芽機率提升',
      description: '夜幕深沉，霧氣安靜凝聚。此時入林瘴氣侵擾減弱，也更容易採到霧光葉。',
      yardBonusLeaf: 0,
      dewRegenBonus: 1,
      exploreMiasmaMultiplier: 0.78,
      exploreRareWeightBonus: 8,
      exploreStardustBonus: 1,
      teaCoinMultiplier: 1.0,
      teaStardustMultiplier: 1.15,
    },
    {
      id: 'crescent_moon',
      name: '弦月',
      effectSummary: '茶資收益 +20% · 露水甘冽',
      description: '微彎月鉤懸於屋簷，茶香清朗。櫃檯招待所得茶資增加，晨露亦額外豐沛。',
      yardBonusLeaf: 0,
      dewRegenBonus: 2,
      exploreMiasmaMultiplier: 0.95,
      exploreRareWeightBonus: 4,
      exploreStardustBonus: 0,
      teaCoinMultiplier: 1.2,
      teaStardustMultiplier: 1.0,
    },
    {
      id: 'full_moon',
      name: '滿月',
      effectSummary: '後院多收 1 芽 · 滿月茶大幅加成',
      description: '銀輝灑滿石階與茶田。後院收成額外多得星芽，沖泡滿月琉璃露更有豐厚星塵。',
      yardBonusLeaf: 1,
      dewRegenBonus: 1,
      exploreMiasmaMultiplier: 1.1,
      exploreRareWeightBonus: 12,
      exploreStardustBonus: 2,
      teaCoinMultiplier: 1.1,
      teaStardustMultiplier: 1.25,
    },
  ] as MoonPhaseConfig[],

  /** 資源名稱與說明 */
  RESOURCES: {
    star_sprout: { id: 'star_sprout', name: '星芽葉', shortDesc: '後院與霧林常見的溫潤茶葉' },
    mist_leaf: { id: 'mist_leaf', name: '霧光葉', shortDesc: '帶著夜露微光的進階葉材' },
    moon_bud: { id: 'moon_bud', name: '月魄芽', shortDesc: '月華凝聚的稀有嫩芽' },
    dew: { id: 'dew', name: '晨露', shortDesc: '澆灌茶苗與沖泡茶飲必備' },
    coins: { id: 'coins', name: '茶資', shortDesc: '奉茶所得金幣，用於基礎升級' },
    stardust: { id: 'stardust', name: '星塵', shortDesc: '微光餘韻，解鎖古譜與強化靈燈' },
  } as Record<LeafId | 'dew' | 'coins' | 'stardust', ResourceMeta>,

  /** 霧林節點池（調整 weight 即可控制出現機率） */
  NODE_POOL: [
    {
      type: 'safe_harvest',
      title: '青苔茶叢',
      subtitle: '安全採集',
      riskLabel: '平穩',
      weight: 34,
      minStep: 1,
      staminaDelta: -16,
      miasmaDelta: 8,
      dewDelta: 0,
      stardustRange: [0, 1],
      loot: { star_sprout: 2 },
      outcomeText: '你在濕潤青苔旁仔細摘下兩枚完整星芽葉，衣袖只沾上些許夜露。',
    },
    {
      type: 'risky_sprout',
      title: '幽瘴芽坡',
      subtitle: '高風險星芽',
      riskLabel: '微險',
      weight: 26,
      minStep: 1,
      staminaDelta: -24,
      miasmaDelta: 28,
      dewDelta: 0,
      stardustRange: [2, 4],
      loot: { mist_leaf: 1, moon_bud: 1 },
      outcomeText: '穿過微涼濃霧，坡頂正閃著銀白嫩芽。雖耗去不少心神，收穫卻頗為珍稀。',
    },
    {
      type: 'mist_spirit',
      title: '燈影霧靈',
      subtitle: '霧靈事件',
      riskLabel: '奇遇',
      weight: 22,
      minStep: 1,
      staminaDelta: -10,
      miasmaDelta: 10,
      dewDelta: 0,
      stardustRange: [1, 3],
      loot: {},
      outcomeText: '一盞浮動的小燈在竹林間停駐，彷彿在等待旅人回應。',
    },
    {
      type: 'dew_spring',
      title: '露水淺泉',
      subtitle: '露水泉',
      riskLabel: '休憩',
      weight: 18,
      minStep: 1,
      staminaDelta: 14,
      miasmaDelta: -18,
      dewDelta: 2,
      stardustRange: [1, 1],
      loot: {},
      outcomeText: '你舀起甘冷泉水潤喉，順手將晨露收入竹筒，瘴意散去不少。',
    },
    {
      type: 'rest_point',
      title: '石燈歇腳亭',
      subtitle: '休息點',
      riskLabel: '休憩',
      weight: 16,
      minStep: 2,
      staminaDelta: 28,
      miasmaDelta: -22,
      dewDelta: 1,
      stardustRange: [0, 1],
      loot: {},
      outcomeText: '石燈暖光驅散寒意，你在簷下調息片刻，重新穩住呼吸。',
    },
    {
      type: 'ancient_tree',
      title: '月下古茶樹',
      subtitle: '稀有採集',
      riskLabel: '微險',
      weight: 14,
      minStep: 3,
      staminaDelta: -26,
      miasmaDelta: 26,
      dewDelta: 0,
      stardustRange: [3, 5],
      loot: { star_sprout: 1, mist_leaf: 1, moon_bud: 1 },
      outcomeText: '古樹枝椏低垂，露珠滑過百年老枝。你珍重收下幾片散發清芬的嫩芽。',
    },
  ] as NodeConfig[],

  /** 霧靈事件的兩種抉擇 */
  SPIRIT_CHOICES: [
    {
      id: 'offer_dew',
      label: '獻上 1 滴晨露',
      dewCost: 1,
      detail: '獲贈月魄芽 ×1 與星塵 +4，並消除部分瘴氣。',
    },
    {
      id: 'walk_past',
      label: '靜步拱手繞行',
      dewCost: 0,
      detail: '隨機結果：可能拾得霧光葉與星塵，也可能驚擾微霧。',
    },
  ] as SpiritChoiceConfig[],

  /** 茶飲配方表（含 1 款月相聯動配方 + 1 款可解鎖古韻配方） */
  RECIPES: [
    {
      id: 'clear_star_tea',
      name: '清露星芽茶',
      description: '茶湯澄澈淡雅，是夜幕旅人最常點的入門溫茶。',
      ingredients: { star_sprout: 2, dew: 1 },
      baseCoins: 18,
      baseStardust: 2,
    },
    {
      id: 'mist_celadon_tea',
      name: '霧隱青瓷煎',
      description: '融合霧光葉的微涼餘韻，入喉後留有淡薄蘭香。',
      ingredients: { star_sprout: 2, mist_leaf: 1 },
      baseCoins: 34,
      baseStardust: 4,
    },
    {
      id: 'full_moon_glazed_dew',
      name: '滿月琉璃露',
      description: '月魄芽遇露化出銀光；若於滿月之夜沖泡，回響格外豐厚。',
      ingredients: { star_sprout: 1, moon_bud: 1, dew: 1 },
      baseCoins: 46,
      baseStardust: 6,
      affinityMoon: 'full_moon',
      affinityCoinMultiplier: 1.8,
      affinityStardustMultiplier: 2.0,
      affinityLabel: '滿月聯動：茶資 ×1.8 · 星塵 ×2.0',
    },
    {
      id: 'star_river_heritage',
      name: '星河古韻茶',
      description: '需解鎖「古韻茶譜」方可沖泡，能引來遠方行旅獻上重金與星塵。',
      ingredients: { mist_leaf: 2, moon_bud: 1, dew: 1 },
      baseCoins: 82,
      baseStardust: 11,
      requiresUpgrade: 'ancient_recipe_book',
    },
  ] as RecipeConfig[],

  /** 永久升級樹（跨輪迴保留） */
  UPGRADES: [
    {
      id: 'bigger_satchel',
      name: '擴大竹編行囊',
      description: '加寬雙層竹簍，讓每次入林採集能帶回更多茶葉。',
      currency: 'coins',
      maxLevel: 4,
      costs: [35, 65, 110, 175],
      effectLabel: (lv) => `行囊上限 +${lv * 2}`,
    },
    {
      id: 'calm_incense',
      name: '凝神香爐',
      description: '隨身配戴安神小爐，提高體力上限並增強瘴氣抗性。',
      currency: 'coins',
      maxLevel: 4,
      costs: [40, 75, 125, 190],
      effectLabel: (lv) => `體力上限 +${lv * 15} · 瘴氣抗性 +${lv * 20}`,
    },
    {
      id: 'moonlit_nursery',
      name: '月光苗圃',
      description: '以青玉導引月華入土，提高後院星芽收成倍率。',
      currency: 'coins',
      maxLevel: 4,
      costs: [45, 85, 140, 210],
      effectLabel: (lv) => `收成倍率 ×${(1 + lv * 0.25).toFixed(2)}`,
    },
    {
      id: 'ancient_recipe_book',
      name: '古韻茶譜',
      description: '拂去舊櫃灰塵的泛黃秘冊，永久解鎖「星河古韻茶」。',
      currency: 'stardust',
      maxLevel: 1,
      costs: [14],
      effectLabel: (lv) => (lv >= 1 ? '已解鎖古韻秘方' : '解鎖第 4 種茶飲配方'),
    },
    {
      id: 'stardust_lantern',
      name: '星塵引燈',
      description: '簷前掛上微光紙燈，增加奉茶與撤退保底所得的星塵。',
      currency: 'stardust',
      maxLevel: 3,
      costs: [10, 22, 38],
      effectLabel: (lv) => `星塵收益 ×${(1 + lv * 0.25).toFixed(2)}`,
    },
  ] as UpgradeConfig[],

  /** 茶屋訪客語錄（泡茶結算時顯示） */
  GUEST_QUOTES: [
    '「夜風稍涼，這一盞正好暖透指尖。」',
    '「簷上月色落進杯心，比去年更清澈了。」',
    '「方才在霧林迷了方向，聞著茶香才找回石階。」',
    '「茶湯裡有股安靜的星光味，多謝掌櫃款待。」',
    '「難得在深宵遇見仍亮燈的茶屋，這份茶資請收下。」',
  ],
};

/* ---------------- 圖鑑系統（Codex）設定表與型別 ---------------- */

export interface CodexLeafEntry {
  id: LeafId;
  name: string;
  rarity: '常見' | '珍稀' | '秘藏';
  origin: string;
  tastingNote: string;
  unlockHint: string;
  swatchHex: string;
  swatchLabel: string;
}

export interface CodexRecipeEntry {
  id: string;
  name: string;
  liquorName: string;
  swatchHex: string;
  accentHex: string;
  aromaNote: string;
  unlockHint: string;
  moonNote: string;
}

export interface CodexMoonEventEntry {
  id: MoonEventId;
  name: string;
  moonPhase?: MoonPhaseId;
  omenLabel: string;
  effectNote: string;
  lore: string;
  unlockHint: string;
  accentHex: string;
}

export interface GuestProfile {
  id: GuestId;
  name: string;
  title: string;
  isHidden: boolean;
  favoriteRecipeId: string;
  defaultMood: GuestMood;
  afterMood: GuestMood;
  lore: string;
  unlockHint: string;
  beforeLines: string[];
  afterLines: string[];
  /** 好感 2 級以上解鎖的額外熟稔台詞 */
  bondLines: string[];
  /** 好感 1 / 2 / 3 級依序解鎖的圖鑑備註 */
  affinityNotes: [string, string, string];
}

/** 好感度等級門檻（點數 -> 0~3 級） */
export const AFFINITY_THRESHOLDS = [0, 1, 3, 6] as const;
export const AFFINITY_LEVEL_LABELS = ['初見', '熟識', '知音', '摯友'] as const;

export function getAffinityLevel(points: number): 0 | 1 | 2 | 3 {
  if (points >= AFFINITY_THRESHOLDS[3]) return 3;
  if (points >= AFFINITY_THRESHOLDS[2]) return 2;
  if (points >= AFFINITY_THRESHOLDS[1]) return 1;
  return 0;
}

/* ---------------- 茶席器具槽位設定表 ---------------- */

export interface EquipmentConfig<T extends string> {
  id: T;
  slot: 'teapot' | 'incense';
  name: string;
  description: string;
  effectLabel: string;
  unlockCurrency?: 'coins' | 'stardust';
  unlockCost?: number;
  coinBonusPct?: number;
  stardustBonusPct?: number;
  tempWidthBonus?: number;
  staminaBonus?: number;
  miasmaBonus?: number;
  affinityGainBonus?: number;
}

export const EQUIPMENT_CATALOG: {
  teapots: EquipmentConfig<TeapotId>[];
  incenses: EquipmentConfig<IncenseId>[];
} = {
  teapots: [
    {
      id: 'clay_pot',
      slot: 'teapot',
      name: '素陶小壺',
      description: '初開茶屋時備下的舊陶壺，溫潤穩妥。',
      effectLabel: '基礎平衡（無額外加成）',
    },
    {
      id: 'celadon_pot',
      slot: 'teapot',
      name: '青瓷提樑壺',
      description: '釉色如雨過天青，能讓茶香格外清亮。',
      effectLabel: '奉茶茶資 +15%',
      unlockCurrency: 'coins',
      unlockCost: 48,
      coinBonusPct: 0.15,
    },
    {
      id: 'star_gold_pot',
      slot: 'teapot',
      name: '星紋金蓋壺',
      description: '壺蓋鑲有星屑金邊，聚熱穩溫且餘韻悠長。',
      effectLabel: '奉茶星塵 +25% · 控溫目標區更寬',
      unlockCurrency: 'stardust',
      unlockCost: 16,
      stardustBonusPct: 0.25,
      tempWidthBonus: 0.05,
    },
  ],
  incenses: [
    {
      id: 'bamboo_censer',
      slot: 'incense',
      name: '竹簡素爐',
      description: '簡雅的青竹小爐，伴著淡淡草木煙息。',
      effectLabel: '基礎平衡（無額外加成）',
    },
    {
      id: 'pine_censer',
      slot: 'incense',
      name: '松煙安神爐',
      description: '點燃松針清香，外出霧林更能定心禦瘴。',
      effectLabel: '霧林體力上限 +10 · 瘴氣抗性 +15',
      unlockCurrency: 'coins',
      unlockCost: 45,
      staminaBonus: 10,
      miasmaBonus: 15,
    },
    {
      id: 'moon_jade_censer',
      slot: 'incense',
      name: '月玉澄心爐',
      description: '溫潤玉爐令茶室倍感安心，夜客更易敞開心扉。',
      effectLabel: '客人好感每次 +1 · 奉茶星塵 +15%',
      unlockCurrency: 'stardust',
      unlockCost: 14,
      affinityGainBonus: 1,
      stardustBonusPct: 0.15,
    },
  ],
};

/* ---------------- 星芽樹（獨立技能樹）節點設定表 ---------------- */

export interface SkillTreeNodeConfig {
  id: UpgradeId;
  /** SVG 座標（viewBox 640x440） */
  x: number;
  y: number;
  /** 從樹幹或父節點生長至此的 SVG 曲線路徑 */
  branchPath: string;
  /** 前置節點（空陣列表示根節點可直接解鎖；多項時符合其一即可） */
  requiresAny: UpgradeId[];
  leafStyle: SkillLeafStyle;
  leafColor: string;
  leafGlow: string;
  leafAngle: number;
  branchLabel: string;
}

export const SKILL_TREE_CONFIG: SkillTreeNodeConfig[] = [
  {
    id: 'bigger_satchel',
    x: 196,
    y: 274,
    branchPath: 'M316 322 C276 312, 238 296, 196 274',
    requiresAny: [],
    leafStyle: 'celadon_willow',
    leafColor: '#6fb5a6',
    leafGlow: '#a6e3c9',
    leafAngle: -28,
    branchLabel: '霧林左枝',
  },
  {
    id: 'moonlit_nursery',
    x: 444,
    y: 274,
    branchPath: 'M324 322 C364 312, 402 296, 444 274',
    requiresAny: [],
    leafStyle: 'emerald_sprout',
    leafColor: '#84d2a9',
    leafGlow: '#c2f7da',
    leafAngle: 28,
    branchLabel: '苗圃右枝',
  },
  {
    id: 'calm_incense',
    x: 158,
    y: 174,
    branchPath: 'M196 274 C172 246, 160 214, 158 174',
    requiresAny: ['bigger_satchel'],
    leafStyle: 'gold_ginkgo',
    leafColor: '#d9b46a',
    leafGlow: '#f7e5b0',
    leafAngle: -16,
    branchLabel: '安神高枝',
  },
  {
    id: 'stardust_lantern',
    x: 482,
    y: 174,
    branchPath: 'M444 274 C468 246, 480 214, 482 174',
    requiresAny: ['moonlit_nursery'],
    leafStyle: 'moon_blossom',
    leafColor: '#e9cf8f',
    leafGlow: '#fff2cc',
    leafAngle: 18,
    branchLabel: '引燈高枝',
  },
  {
    id: 'ancient_recipe_book',
    x: 320,
    y: 94,
    branchPath: 'M320 226 C318 178, 320 138, 320 94',
    requiresAny: ['calm_incense', 'stardust_lantern'],
    leafStyle: 'star_lotus',
    leafColor: '#a6e3c9',
    leafGlow: '#f7e7ba',
    leafAngle: 0,
    branchLabel: '樹冠秘芽',
  },
];

export interface CodexState {
  seen: {
    leaves: LeafId[];
    recipes: string[];
    moonEvents: MoonEventId[];
    guests: GuestId[];
  };
  crafted: {
    recipes: string[];
  };
  discovered: {
    leaves: LeafId[];
    moonEvents: MoonEventId[];
    guests: GuestId[];
  };
}

export const MOOD_META: Record<GuestMood, { label: string; textClass: string; borderClass: string; bgClass: string }> = {
  calm: {
    label: '平靜',
    textClass: 'text-[#a6e3c9]',
    borderClass: 'border-[#3f7569]',
    bgClass: 'bg-[#17302d]',
  },
  curious: {
    label: '好奇',
    textClass: 'text-[#f0d79a]',
    borderClass: 'border-[#7a683f]',
    bgClass: 'bg-[#2c2718]',
  },
  moved: {
    label: '動容',
    textClass: 'text-[#f4c6b5]',
    borderClass: 'border-[#8a5b4e]',
    bgClass: 'bg-[#33221f]',
  },
  wary: {
    label: '微警',
    textClass: 'text-[#b5d6e8]',
    borderClass: 'border-[#486d80]',
    bgClass: 'bg-[#172833]',
  },
};

export const CODEX_LEAVES: CodexLeafEntry[] = [
  {
    id: 'star_sprout',
    name: '星芽葉',
    rarity: '常見',
    origin: '後院陶盆 · 霧林青苔叢',
    tastingNote: '清甜微回甘，帶有雨後嫩草與淡淡晨露氣息。',
    unlockHint: '在後院採收或於霧林採集即可收入。',
    swatchHex: '#7ec4a8',
    swatchLabel: '初芽青',
  },
  {
    id: 'mist_leaf',
    name: '霧光葉',
    rarity: '珍稀',
    origin: '霧林幽瘴坡 · 燈影霧靈',
    tastingNote: '涼潤細膩，尾韻透出一絲似蘭非蘭的夜霧香。',
    unlockHint: '於霧林高風險節點或霧靈事件中採集獲得。',
    swatchHex: '#59a6a8',
    swatchLabel: '霧青瓷',
  },
  {
    id: 'moon_bud',
    name: '月魄芽',
    rarity: '秘藏',
    origin: '幽瘴芽坡 · 古茶樹 · 霧靈贈禮',
    tastingNote: '含在舌尖微涼化開，如碎銀般明亮清澈。',
    unlockHint: '向燈影霧靈獻露，或探索月下古茶樹獲得。',
    swatchHex: '#e2d098',
    swatchLabel: '月魄金',
  },
];

export const CODEX_RECIPES: CodexRecipeEntry[] = [
  {
    id: 'clear_star_tea',
    name: '清露星芽茶',
    liquorName: '澄碧露色',
    swatchHex: '#7ec4a8',
    accentHex: '#c8f2e0',
    aromaNote: '清澈甘潤，適合夜風初涼時暖手醒神。',
    unlockHint: '基礎配方，首次親手沖泡即可登錄完成紀錄。',
    moonNote: '任何月相皆能泡出穩定清香。',
  },
  {
    id: 'mist_celadon_tea',
    name: '霧隱青瓷煎',
    liquorName: '天青霧色',
    swatchHex: '#59a6a8',
    accentHex: '#bdeaf0',
    aromaNote: '前段微涼，後段浮出幽遠木質蘭香。',
    unlockHint: '集齊星芽葉與霧光葉於茶屋沖泡。',
    moonNote: '弦月之夜茶資尤為豐厚。',
  },
  {
    id: 'full_moon_glazed_dew',
    name: '滿月琉璃露',
    liquorName: '琉璃銀金',
    swatchHex: '#dfd09d',
    accentHex: '#fff6da',
    aromaNote: '茶面浮起淡金月暈，入口滑潤如凝露。',
    unlockHint: '取得月魄芽後於茶屋親手沖泡。',
    moonNote: '滿月聯動：茶資 ×1.8 · 星塵 ×2.0。',
  },
  {
    id: 'star_river_heritage',
    name: '星河古韻茶',
    liquorName: '琥珀星輝',
    swatchHex: '#c89b54',
    accentHex: '#ffe8a8',
    aromaNote: '濃厚陳韻如古林長風，餘香繞樑許久不散。',
    unlockHint: '於星芽樹解鎖「古韻茶譜」並沖泡一次。',
    moonNote: '能吸引隱沒深霧中的無名霧客造訪。',
  },
];

export const CODEX_MOON_EVENTS: CodexMoonEventEntry[] = [
  {
    id: 'new_moon_veil',
    name: '新月垂簾',
    moonPhase: 'new_moon',
    omenLabel: '常駐月相',
    effectNote: '霧林瘴氣侵擾減弱，霧光葉與稀有芽出現機率提升。',
    lore: '無月之夜山林歸於靜默，唯有屋簷下的暖燈與霧氣相互照映。',
    unlockHint: '迎來「新月」時自動收錄。',
    accentHex: '#84b9bd',
  },
  {
    id: 'crescent_dew',
    name: '弦月凝露',
    moonPhase: 'crescent_moon',
    omenLabel: '常駐月相',
    effectNote: '晨露格外豐沛，茶屋招待茶資 +20%。',
    lore: '細鉤月光映在青瓷杯沿，夜行旅人總在此時格外願意駐足。',
    unlockHint: '推進月相至「弦月」即可收錄。',
    accentHex: '#f0d79a',
  },
  {
    id: 'full_moon_tide',
    name: '滿月潮輝',
    moonPhase: 'full_moon',
    omenLabel: '常駐月相',
    effectNote: '後院額外多收 1 葉；沖泡滿月琉璃露享雙倍星塵加成。',
    lore: '整片星芽田彷彿吸飽銀輝，輕輕搖曳便會灑落細微星塵。',
    unlockHint: '推進月相至「滿月」即可收錄。',
    accentHex: '#f7e6b7',
  },
  {
    id: 'spirit_lantern_omen',
    name: '燈影霧靈夜訪',
    omenLabel: '稀有異象',
    effectNote: '於霧林遇見浮動紙燈，可獻露祈福換取月魄芽與星塵。',
    lore: '據說燈影本是昔日茶客遺落的念想，循著熟悉茶香徘徊竹徑。',
    unlockHint: '在霧林探索中遭遇「燈影霧靈」節點。',
    accentHex: '#a6e3c9',
  },
];

export const GUEST_ROSTER: GuestProfile[] = [
  {
    id: 'chen_yan',
    name: '沉硯',
    title: '夜間抄書人',
    isHidden: false,
    favoriteRecipeId: 'clear_star_tea',
    defaultMood: 'calm',
    afterMood: 'moved',
    lore: '習慣在子夜整理舊書坊的殘卷，總是帶著一只磨損的銅墨盒走進茶屋。',
    unlockHint: '沖泡「清露星芽茶」招待夜客即可遇見。',
    beforeLines: [
      '「今晚風稍涼，煩請掌櫃來一盞最清淡的星芽吧。」',
      '「抄了半夜舊詩，手指都有些僵了，能坐窗邊嗎？」',
    ],
    afterLines: [
      '「澄澈甘潤，腦海裡積著的字句好像忽然都順了。」',
      '「這一盞剛剛好暖透指尖，下回再帶新抄的冊子來。」',
    ],
    bondLines: [
      '「老位置真令人安心。我替茶屋題了幅小楷招牌，改日帶來。」',
    ],
    affinityNotes: [
      '偏愛不加過多綴飾的純淨茶湯，總在子時過後現身。',
      '曾替已歇業的老書坊搶救數十卷古茶譜殘頁。',
      '如今視星芽茶屋為夜行途中唯一能卸下防備的歸處。',
    ],
  },
  {
    id: 'su_ying',
    name: '疏影',
    title: '採藥畫師',
    isHidden: false,
    favoriteRecipeId: 'mist_celadon_tea',
    defaultMood: 'curious',
    afterMood: 'moved',
    lore: '揹著竹畫筒穿梭霧林寫生，專門記錄夜間才會發亮的奇異葉脈。',
    unlockHint: '沖泡「霧隱青瓷煎」招待她品評茶色。',
    beforeLines: [
      '「方才在林邊聞到好特別的蘭香，莫非是新煎的霧光葉？」',
      '「讓我看看今晚的茶湯成色，說不定能調進下一幅畫裡。」',
    ],
    afterLines: [
      '「天青裡藏著微光，這顏色連礦彩都調不出來。」',
      '「太美了……多謝掌櫃，這幾枚茶資請務必收下。」',
    ],
    bondLines: [
      '「這卷繪著星芽田月色的手稿送你，畫裡的光可是比不上實景呢。」',
    ],
    affinityNotes: [
      '攜帶的竹畫筒裡藏著她親手研製的青瓷礦彩。',
      '悄悄在霧林深處標記了幾株未被發現的微光嫩芽。',
      '立誓要把茶屋四時月相的茶湯色澤全數畫成畫冊。',
    ],
  },
  {
    id: 'gu_he',
    name: '孤鶴',
    title: '守燈渡客',
    isHidden: false,
    favoriteRecipeId: 'full_moon_glazed_dew',
    defaultMood: 'calm',
    afterMood: 'moved',
    lore: '戴著寬簷竹斗笠的旅人，總在月華最盛的夜晚替遠行人引路。',
    unlockHint: '沖泡「滿月琉璃露」款待守燈渡客。',
    beforeLines: [
      '「銀輝滿徑，正好經過屋簷下討一盞月色。」',
      '「遠渡的路還長，先借茶屋的暖燈歇一歇腳。」',
    ],
    afterLines: [
      '「杯心浮著一整輪月亮，連心底的塵埃也沉下去了。」',
      '「好久沒喝過如此清朗的茶，願星燈長伴此間。」',
    ],
    bondLines: [
      '「我渡過無數霧夜，只有這裡的燈光從不會讓人迷失。」',
    ],
    affinityNotes: [
      '斗笠邊繫著的淡金穗子，據說是昔日星芽樹的第一批絲線。',
      '曾在濃霧之夜救下迷途的旅人，只收取一盞溫茶作謝禮。',
      '每逢滿月便會繞道而來，替茶屋屋簷悄然添滿燈油。',
    ],
  },
  {
    id: 'mist_traveler',
    name: '無名霧客',
    title: '深霧隱客',
    isHidden: true,
    favoriteRecipeId: 'star_river_heritage',
    defaultMood: 'wary',
    afterMood: 'moved',
    lore: '披著半透明霧紗的神秘行者，唯有在古韻茶香或滿月燈影共鳴時才會現身。',
    unlockHint: '沖泡「星河古韻茶」，或於滿月沖泡琉璃露時偶遇。',
    beforeLines: [
      '「……你點燃的燈火，竟能穿過這麼厚的霧氣？」',
      '「這股古韻茶香，已經幾百年沒在山徑間飄散過了。」',
    ],
    afterLines: [
      '「原來人間的茶屋，依然留著溫熱的星光。這些星塵，算我謝禮。」',
      '「我記住這盞茶的味道了……往後霧深之時，或許還會再來。」',
    ],
    bondLines: [
      '「若是哪夜山霧再起，只需點亮那盞星燈，我便聽得見。」',
    ],
    affinityNotes: [
      '無人見過霧紗底下的面容，唯有那雙映著燈光的眼眸。',
      '其實是霧林最古老那株茶樹的守望者。',
      '終於放下百年的戒心，願以茶香與掌櫃立下無言之約。',
    ],
  },
];

export const MOON_PHASE_TO_EVENT_ID: Record<MoonPhaseId, MoonEventId> = {
  new_moon: 'new_moon_veil',
  crescent_moon: 'crescent_dew',
  full_moon: 'full_moon_tide',
};

export function createInitialCodex(initialMoonPhase: MoonPhaseId = 'new_moon'): CodexState {
  const firstEvent = MOON_PHASE_TO_EVENT_ID[initialMoonPhase];
  return {
    seen: {
      leaves: ['star_sprout'],
      recipes: ['clear_star_tea', 'mist_celadon_tea', 'full_moon_glazed_dew'],
      moonEvents: [firstEvent],
      guests: [],
    },
    crafted: {
      recipes: [],
    },
    discovered: {
      leaves: ['star_sprout'],
      moonEvents: [firstEvent],
      guests: [],
    },
  };
}

/* ---------------- 遊戲狀態型別 ---------------- */

export interface PlotState {
  id: number;
  planted: boolean;
  growth: number; // 0 .. plotGrowthRequired
}

export interface ExpeditionLogEntry {
  step: number;
  title: string;
  summary: string;
}

export interface ActiveExpedition {
  phase: 'EXPLORING' | 'SPIRIT_CHOICE' | 'OUTCOME' | 'COMPLETE' | 'RETREAT';
  step: number; // 1 .. totalSteps
  stamina: number;
  staminaMax: number;
  miasma: number;
  miasmaMax: number;
  satchelLimit: number;
  loot: Record<LeafId, number>;
  earnedStardust: number;
  earnedDew: number;
  choices: NodeConfig[];
  selectedNode: NodeConfig | null;
  lastOutcome: {
    title: string;
    text: string;
    gains: string[];
    warnings: string[];
  } | null;
  retreatReason?: 'stamina' | 'miasma';
  retreatKeptLoot?: Record<LeafId, number>;
  retreatFloorStardust?: number;
  log: ExpeditionLogEntry[];
}

export interface DecorationConfig {
  id: DecorationId;
  name: string;
  scene: 'teahouse' | 'yard';
  sceneLabel: string;
  description: string;
  currency: 'coins' | 'stardust';
  cost: number;
}

export const DECORATION_CATALOG: DecorationConfig[] = [
  {
    id: 'moon_scroll_art',
    name: '月影掛軸',
    scene: 'teahouse',
    sceneLabel: '茶屋牆面',
    description: '手繪水墨滿月與松影掛軸，懸於茶爐後方左側壁面。',
    currency: 'coins',
    cost: 24,
  },
  {
    id: 'plum_vase',
    name: '白瓷梅枝瓶',
    scene: 'teahouse',
    sceneLabel: '茶屋櫃檯',
    description: '溫潤青白釉細頸花瓶，插著淡粉微光的寒梅細枝。',
    currency: 'coins',
    cost: 32,
  },
  {
    id: 'star_folding_screen',
    name: '星金屏風',
    scene: 'teahouse',
    sceneLabel: '茶屋角落',
    description: '靛青漆面三折屏風，以金箔描繪星夜山巒，為席間添上靜謐層次。',
    currency: 'stardust',
    cost: 8,
  },
  {
    id: 'wind_chime_arch',
    name: '星璃風鈴架',
    scene: 'yard',
    sceneLabel: '後院步石旁',
    description: '檜木小架懸著琉璃風鈴，隨夜風與短冊輕輕搖曳。',
    currency: 'coins',
    cost: 22,
  },
  {
    id: 'fox_statue',
    name: '青苔石狐',
    scene: 'yard',
    sceneLabel: '霧林門畔',
    description: '披著朱紅圍巾的低多邊形守門小石狐，靜望霧林歸途。',
    currency: 'coins',
    cost: 36,
  },
  {
    id: 'bamboo_fountain',
    name: '竹筒鹿威し',
    scene: 'yard',
    sceneLabel: '晨露井側',
    description: '清雅的青竹水缽與微擺竹筒，池水映著點點月輝。',
    currency: 'stardust',
    cost: 10,
  },
];

export interface GameSaveState {
  schemaVersion: number;
  savedAt: string;
  day: number;
  moonIndex: number; // 0..MOON_PHASES.length - 1
  coins: number;
  stardust: number;
  dew: number;
  leaves: Record<LeafId, number>;
  plots: PlotState[];
  upgrades: Record<UpgradeId, number>;
  morningDewClaimed: boolean;
  expeditionDoneThisCycle: boolean;
  activeExpedition: ActiveExpedition | null;
  stats: {
    totalBrewed: number;
    totalExpeditions: number;
    totalRetreats: number;
    totalHarvested: number;
  };
  codex: CodexState;
  brewAssistMode: boolean;
  equipment: {
    teapot: TeapotId;
    incense: IncenseId;
    unlockedTeapots: TeapotId[];
    unlockedIncenses: IncenseId[];
  };
  decorations: {
    unlocked: DecorationId[];
    placed: DecorationId[];
  };
  guestAffinity: Record<GuestId, number>;
  muted: boolean;
}

export function getActiveEquipment(equipment: GameSaveState['equipment']) {
  const teapot =
    EQUIPMENT_CATALOG.teapots.find((t) => t.id === equipment.teapot) ?? EQUIPMENT_CATALOG.teapots[0];
  const incense =
    EQUIPMENT_CATALOG.incenses.find((c) => c.id === equipment.incense) ?? EQUIPMENT_CATALOG.incenses[0];
  return { teapot, incense };
}

export function getCurrentMoon(moonIndex: number): MoonPhaseConfig {
  const len = GAME_CONFIG.MOON_PHASES.length;
  return GAME_CONFIG.MOON_PHASES[((moonIndex % len) + len) % len];
}

export function getSatchelTotal(loot: Record<LeafId, number>): number {
  return (loot.star_sprout || 0) + (loot.mist_leaf || 0) + (loot.moon_bud || 0);
}

export function getDerivedStats(
  upgrades: Record<UpgradeId, number>,
  equipment?: GameSaveState['equipment']
) {
  const satchelLv = upgrades.bigger_satchel || 0;
  const incenseLv = upgrades.calm_incense || 0;
  const nurseryLv = upgrades.moonlit_nursery || 0;
  const lanternLv = upgrades.stardust_lantern || 0;
  const gear = equipment ? getActiveEquipment(equipment) : null;

  return {
    satchelLimit: GAME_CONFIG.STARTING.baseSatchelLimit + satchelLv * 2,
    staminaMax:
      GAME_CONFIG.STARTING.baseStaminaMax + incenseLv * 15 + (gear?.incense.staminaBonus ?? 0),
    miasmaMax:
      GAME_CONFIG.STARTING.baseMiasmaMax + incenseLv * 20 + (gear?.incense.miasmaBonus ?? 0),
    harvestMultiplier: 1 + nurseryLv * 0.25,
    stardustMultiplier: 1 + lanternLv * 0.25,
    teaCoinBonusPct: gear?.teapot.coinBonusPct ?? 0,
    teaStardustBonusPct:
      (gear?.teapot.stardustBonusPct ?? 0) + (gear?.incense.stardustBonusPct ?? 0),
    tempWidthBonus: gear?.teapot.tempWidthBonus ?? 0,
    affinityGainBonus: gear?.incense.affinityGainBonus ?? 0,
    ancientRecipeUnlocked: (upgrades.ancient_recipe_book || 0) >= 1,
  };
}

export function createInitialEquipment(): GameSaveState['equipment'] {
  return {
    teapot: 'clay_pot',
    incense: 'bamboo_censer',
    unlockedTeapots: ['clay_pot'],
    unlockedIncenses: ['bamboo_censer'],
  };
}

export function createInitialAffinity(): Record<GuestId, number> {
  return {
    chen_yan: 0,
    su_ying: 0,
    gu_he: 0,
    mist_traveler: 0,
  };
}

export function createInitialDecorations(): GameSaveState['decorations'] {
  return {
    unlocked: [],
    placed: [],
  };
}

export function createInitialState(): GameSaveState {
  return {
    schemaVersion: GAME_CONFIG.SAVE_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    day: 1,
    moonIndex: 0,
    coins: GAME_CONFIG.STARTING.coins,
    stardust: GAME_CONFIG.STARTING.stardust,
    dew: GAME_CONFIG.STARTING.dew,
    leaves: { ...GAME_CONFIG.STARTING.leaves },
    plots: Array.from({ length: GAME_CONFIG.STARTING.yardPlotCount }, (_, i) => ({
      id: i,
      planted: i === 0,
      growth: i === 0 ? 1 : 0,
    })),
    upgrades: {
      bigger_satchel: 0,
      calm_incense: 0,
      ancient_recipe_book: 0,
      moonlit_nursery: 0,
      stardust_lantern: 0,
    },
    morningDewClaimed: false,
    expeditionDoneThisCycle: false,
    activeExpedition: null,
    stats: {
      totalBrewed: 0,
      totalExpeditions: 0,
      totalRetreats: 0,
      totalHarvested: 0,
    },
    codex: createInitialCodex('new_moon'),
    brewAssistMode: false,
    equipment: createInitialEquipment(),
    decorations: createInitialDecorations(),
    guestAffinity: createInitialAffinity(),
    muted: false,
  };
}
