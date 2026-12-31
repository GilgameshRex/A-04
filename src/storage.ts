import {
  CODEX_LEAVES,
  CODEX_MOON_EVENTS,
  CODEX_RECIPES,
  createInitialAffinity,
  createInitialCodex,
  createInitialDecorations,
  createInitialEquipment,
  createInitialState,
  DECORATION_CATALOG,
  EQUIPMENT_CATALOG,
  GAME_CONFIG,
  getCurrentMoon,
  GUEST_ROSTER,
  MOON_PHASE_TO_EVENT_ID,
  type ActiveExpedition,
  type CodexState,
  type DecorationId,
  type GameSaveState,
  type GuestId,
  type IncenseId,
  type LeafId,
  type MoonEventId,
  type PlotState,
  type TeapotId,
  type UpgradeId,
} from './gameConfig';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function safeInt(value: unknown, fallback: number, min = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.floor(value));
}

function uniqueFilter<T extends string>(raw: unknown, allowed: readonly T[]): T[] {
  if (!Array.isArray(raw)) return [];
  const allowedSet = new Set<string>(allowed);
  const out: T[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && allowedSet.has(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item as T);
    }
  }
  return out;
}

function pushUnique<T extends string>(list: T[], value: T): T[] {
  return list.includes(value) ? list : [...list, value];
}

function sanitizeLeaves(raw: unknown, fallback: Record<LeafId, number>): Record<LeafId, number> {
  if (!isRecord(raw)) return { ...fallback };
  return {
    star_sprout: safeInt(raw.star_sprout, fallback.star_sprout, 0),
    mist_leaf: safeInt(raw.mist_leaf, fallback.mist_leaf, 0),
    moon_bud: safeInt(raw.moon_bud, fallback.moon_bud, 0),
  };
}

function sanitizeUpgrades(raw: unknown): Record<UpgradeId, number> {
  const base: Record<UpgradeId, number> = {
    bigger_satchel: 0,
    calm_incense: 0,
    ancient_recipe_book: 0,
    moonlit_nursery: 0,
    stardust_lantern: 0,
  };
  if (!isRecord(raw)) return base;

  for (const cfg of GAME_CONFIG.UPGRADES) {
    const val = safeInt(raw[cfg.id], 0, 0);
    base[cfg.id] = Math.min(val, cfg.maxLevel);
  }
  return base;
}

function sanitizePlots(raw: unknown): PlotState[] {
  const expected = GAME_CONFIG.STARTING.yardPlotCount;
  const maxGrowth = GAME_CONFIG.STARTING.plotGrowthRequired;
  const plots: PlotState[] = Array.from({ length: expected }, (_, i) => ({
    id: i,
    planted: false,
    growth: 0,
  }));

  if (!Array.isArray(raw)) return plots;

  for (let i = 0; i < Math.min(expected, raw.length); i++) {
    const item = raw[i];
    if (isRecord(item)) {
      const planted = Boolean(item.planted);
      plots[i] = {
        id: i,
        planted,
        growth: planted ? Math.min(safeInt(item.growth, 0, 0), maxGrowth) : 0,
      };
    }
  }
  return plots;
}

function sanitizeExpedition(raw: unknown): ActiveExpedition | null {
  if (!isRecord(raw)) return null;
  const validPhases = ['EXPLORING', 'SPIRIT_CHOICE', 'OUTCOME', 'COMPLETE', 'RETREAT'];
  if (typeof raw.phase !== 'string' || !validPhases.includes(raw.phase)) return null;

  const step = Math.max(1, Math.min(GAME_CONFIG.EXPEDITION.totalSteps, safeInt(raw.step, 1, 1)));
  const choices = Array.isArray(raw.choices)
    ? raw.choices.filter(
        (c): c is ActiveExpedition['choices'][number] =>
          isRecord(c) && typeof c.type === 'string' && typeof c.title === 'string'
      )
    : [];

  return {
    phase: raw.phase as ActiveExpedition['phase'],
    step,
    stamina: safeInt(raw.stamina, GAME_CONFIG.STARTING.baseStaminaMax, 0),
    staminaMax: Math.max(1, safeInt(raw.staminaMax, GAME_CONFIG.STARTING.baseStaminaMax, 1)),
    miasma: safeInt(raw.miasma, 0, 0),
    miasmaMax: Math.max(1, safeInt(raw.miasmaMax, GAME_CONFIG.STARTING.baseMiasmaMax, 1)),
    satchelLimit: Math.max(1, safeInt(raw.satchelLimit, GAME_CONFIG.STARTING.baseSatchelLimit, 1)),
    loot: sanitizeLeaves(raw.loot, { star_sprout: 0, mist_leaf: 0, moon_bud: 0 }),
    earnedStardust: safeInt(raw.earnedStardust, 0, 0),
    earnedDew: safeInt(raw.earnedDew, 0, 0),
    choices,
    selectedNode:
      isRecord(raw.selectedNode) && typeof raw.selectedNode.type === 'string'
        ? (raw.selectedNode as unknown as ActiveExpedition['selectedNode'])
        : null,
    lastOutcome:
      isRecord(raw.lastOutcome) && typeof raw.lastOutcome.title === 'string'
        ? {
            title: String(raw.lastOutcome.title),
            text: String(raw.lastOutcome.text ?? ''),
            gains: Array.isArray(raw.lastOutcome.gains) ? raw.lastOutcome.gains.map(String) : [],
            warnings: Array.isArray(raw.lastOutcome.warnings) ? raw.lastOutcome.warnings.map(String) : [],
          }
        : null,
    retreatReason:
      raw.retreatReason === 'stamina' || raw.retreatReason === 'miasma' ? raw.retreatReason : undefined,
    retreatKeptLoot: isRecord(raw.retreatKeptLoot)
      ? sanitizeLeaves(raw.retreatKeptLoot, { star_sprout: 0, mist_leaf: 0, moon_bud: 0 })
      : undefined,
    retreatFloorStardust:
      typeof raw.retreatFloorStardust === 'number' ? safeInt(raw.retreatFloorStardust, 0, 0) : undefined,
    log: Array.isArray(raw.log)
      ? raw.log
          .filter((entry) => isRecord(entry) && typeof entry.title === 'string')
          .map((entry) => ({
            step: safeInt(entry.step, 1, 1),
            title: String(entry.title),
            summary: String(entry.summary ?? ''),
          }))
      : [],
  };
}

const VALID_LEAF_IDS = CODEX_LEAVES.map((l) => l.id) as LeafId[];
const VALID_RECIPE_IDS = CODEX_RECIPES.map((r) => r.id);
const VALID_MOON_EVENT_IDS = CODEX_MOON_EVENTS.map((m) => m.id) as MoonEventId[];
const VALID_GUEST_IDS = GUEST_ROSTER.map((g) => g.id) as GuestId[];

function sanitizeCodex(
  rawCodex: unknown,
  inferred: {
    moonIndex: number;
    day: number;
    leaves: Record<LeafId, number>;
    upgrades: Record<UpgradeId, number>;
    totalBrewed: number;
  }
): CodexState {
  const moonPhase = getCurrentMoon(inferred.moonIndex).id;
  const fallback = createInitialCodex(moonPhase);

  const seenRaw = isRecord(rawCodex) && isRecord(rawCodex.seen) ? rawCodex.seen : {};
  const craftedRaw = isRecord(rawCodex) && isRecord(rawCodex.crafted) ? rawCodex.crafted : {};
  const discRaw = isRecord(rawCodex) && isRecord(rawCodex.discovered) ? rawCodex.discovered : {};

  let seenLeaves = uniqueFilter<LeafId>(seenRaw.leaves, VALID_LEAF_IDS);
  let seenRecipes = uniqueFilter<string>(seenRaw.recipes, VALID_RECIPE_IDS);
  let seenMoonEvents = uniqueFilter<MoonEventId>(seenRaw.moonEvents, VALID_MOON_EVENT_IDS);
  let seenGuests = uniqueFilter<GuestId>(seenRaw.guests, VALID_GUEST_IDS);

  let craftedRecipes = uniqueFilter<string>(craftedRaw.recipes, VALID_RECIPE_IDS);

  let discLeaves = uniqueFilter<LeafId>(discRaw.leaves, VALID_LEAF_IDS);
  let discMoonEvents = uniqueFilter<MoonEventId>(discRaw.moonEvents, VALID_MOON_EVENT_IDS);
  let discGuests = uniqueFilter<GuestId>(discRaw.guests, VALID_GUEST_IDS);

  // Merge base guaranteed entries
  for (const id of fallback.seen.leaves) seenLeaves = pushUnique(seenLeaves, id);
  for (const id of fallback.seen.recipes) seenRecipes = pushUnique(seenRecipes, id);
  for (const id of fallback.seen.moonEvents) seenMoonEvents = pushUnique(seenMoonEvents, id);
  for (const id of fallback.discovered.leaves) discLeaves = pushUnique(discLeaves, id);
  for (const id of fallback.discovered.moonEvents) discMoonEvents = pushUnique(discMoonEvents, id);

  // Infer discoveries from existing v1/v2 inventory & progression so migrated players keep earned knowledge
  for (const id of VALID_LEAF_IDS) {
    if (inferred.leaves[id] > 0) {
      seenLeaves = pushUnique(seenLeaves, id);
      discLeaves = pushUnique(discLeaves, id);
    }
  }
  if ((inferred.upgrades.ancient_recipe_book || 0) >= 1) {
    seenRecipes = pushUnique(seenRecipes, 'star_river_heritage');
  }
  // If old save already passed multiple days, credit the visited moon phase events
  for (let d = 0; d < Math.min(inferred.day, GAME_CONFIG.MOON_PHASES.length); d++) {
    const evt = MOON_PHASE_TO_EVENT_ID[getCurrentMoon(d).id];
    seenMoonEvents = pushUnique(seenMoonEvents, evt);
    discMoonEvents = pushUnique(discMoonEvents, evt);
  }
  if (inferred.totalBrewed > 0 && craftedRecipes.length === 0) {
    craftedRecipes = pushUnique(craftedRecipes, 'clear_star_tea');
    seenGuests = pushUnique(seenGuests, 'chen_yan');
    discGuests = pushUnique(discGuests, 'chen_yan');
  }

  return {
    seen: {
      leaves: seenLeaves,
      recipes: seenRecipes,
      moonEvents: seenMoonEvents,
      guests: seenGuests,
    },
    crafted: {
      recipes: craftedRecipes,
    },
    discovered: {
      leaves: discLeaves,
      moonEvents: discMoonEvents,
      guests: discGuests,
    },
  };
}

const VALID_TEAPOT_IDS = EQUIPMENT_CATALOG.teapots.map((t) => t.id) as TeapotId[];
const VALID_INCENSE_IDS = EQUIPMENT_CATALOG.incenses.map((c) => c.id) as IncenseId[];

function sanitizeEquipment(raw: unknown): GameSaveState['equipment'] {
  const fallback = createInitialEquipment();
  if (!isRecord(raw)) return fallback;

  let unlockedTeapots = uniqueFilter<TeapotId>(raw.unlockedTeapots, VALID_TEAPOT_IDS);
  let unlockedIncenses = uniqueFilter<IncenseId>(raw.unlockedIncenses, VALID_INCENSE_IDS);
  unlockedTeapots = pushUnique(unlockedTeapots, 'clay_pot');
  unlockedIncenses = pushUnique(unlockedIncenses, 'bamboo_censer');

  const teapot =
    typeof raw.teapot === 'string' && unlockedTeapots.includes(raw.teapot as TeapotId)
      ? (raw.teapot as TeapotId)
      : 'clay_pot';
  const incense =
    typeof raw.incense === 'string' && unlockedIncenses.includes(raw.incense as IncenseId)
      ? (raw.incense as IncenseId)
      : 'bamboo_censer';

  return {
    teapot,
    incense,
    unlockedTeapots,
    unlockedIncenses,
  };
}

const VALID_DECORATION_IDS = DECORATION_CATALOG.map((d) => d.id) as DecorationId[];

function sanitizeDecorations(raw: unknown): GameSaveState['decorations'] {
  const fallback = createInitialDecorations();
  if (!isRecord(raw)) return fallback;
  const unlocked = uniqueFilter<DecorationId>(raw.unlocked, VALID_DECORATION_IDS);
  const placedRaw = uniqueFilter<DecorationId>(raw.placed, VALID_DECORATION_IDS);
  const placed = placedRaw.filter((id) => unlocked.includes(id));
  return { unlocked, placed };
}

function sanitizeAffinity(
  raw: unknown,
  discoveredGuests: GuestId[],
  fromVersion: number
): Record<GuestId, number> {
  const base = createInitialAffinity();
  const obj = isRecord(raw) ? raw : {};
  for (const id of VALID_GUEST_IDS) {
    base[id] = safeInt(obj[id], 0, 0);
    // 舊版存檔升至 v3 時，已造訪常客給予基礎好感 1 點（熟識）
    if (fromVersion < 3 && discoveredGuests.includes(id) && base[id] < 1) {
      base[id] = 1;
    }
  }
  return base;
}

/**
 * 存檔遷移：支援 v1/v2 -> v3 自動升級，並安全淨化缺欄或損毀資料。
 */
export function migrateAndSanitizeSave(raw: unknown): { state: GameSaveState; migrated: boolean } | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.schemaVersion !== 'number') return null;

  const fallback = createInitialState();
  const moonLen = GAME_CONFIG.MOON_PHASES.length;
  const rawStats = isRecord(raw.stats) ? raw.stats : {};
  const fromVersion = Math.floor(raw.schemaVersion);
  const migrated = fromVersion < GAME_CONFIG.SAVE_SCHEMA_VERSION;

  const day = Math.max(1, safeInt(raw.day, fallback.day, 1));
  const moonIndex = safeInt(raw.moonIndex, 0, 0) % moonLen;
  const leaves = sanitizeLeaves(raw.leaves, fallback.leaves);
  const upgrades = sanitizeUpgrades(raw.upgrades);
  const totalBrewed = safeInt(rawStats.totalBrewed, 0, 0);

  const codex = sanitizeCodex(raw.codex, {
    moonIndex,
    day,
    leaves,
    upgrades,
    totalBrewed,
  });

  const equipment = sanitizeEquipment(raw.equipment);
  const decorations = sanitizeDecorations(raw.decorations);
  const guestAffinity = sanitizeAffinity(raw.guestAffinity, codex.discovered.guests, fromVersion);

  const state: GameSaveState = {
    schemaVersion: GAME_CONFIG.SAVE_SCHEMA_VERSION,
    savedAt: typeof raw.savedAt === 'string' ? raw.savedAt : new Date().toISOString(),
    day,
    moonIndex,
    coins: safeInt(raw.coins, fallback.coins, 0),
    stardust: safeInt(raw.stardust, fallback.stardust, 0),
    dew: safeInt(raw.dew, fallback.dew, 0),
    leaves,
    plots: sanitizePlots(raw.plots),
    upgrades,
    morningDewClaimed: Boolean(raw.morningDewClaimed),
    expeditionDoneThisCycle: Boolean(raw.expeditionDoneThisCycle),
    activeExpedition: sanitizeExpedition(raw.activeExpedition),
    stats: {
      totalBrewed,
      totalExpeditions: safeInt(rawStats.totalExpeditions, 0, 0),
      totalRetreats: safeInt(rawStats.totalRetreats, 0, 0),
      totalHarvested: safeInt(rawStats.totalHarvested, 0, 0),
    },
    codex,
    brewAssistMode: Boolean(raw.brewAssistMode),
    equipment,
    decorations,
    guestAffinity,
    muted: Boolean(raw.muted),
  };

  return { state, migrated };
}

export function sanitizeSaveData(raw: unknown): GameSaveState | null {
  const result = migrateAndSanitizeSave(raw);
  return result ? result.state : null;
}

export function loadSaveFromStorage(): {
  state: GameSaveState;
  hasExistingSave: boolean;
  recovered: boolean;
  migrated: boolean;
} {
  try {
    const rawText = window.localStorage.getItem(GAME_CONFIG.SAVE_STORAGE_KEY);
    if (!rawText) {
      return { state: createInitialState(), hasExistingSave: false, recovered: false, migrated: false };
    }
    const parsed = JSON.parse(rawText);
    const result = migrateAndSanitizeSave(parsed);
    if (!result) {
      return { state: createInitialState(), hasExistingSave: false, recovered: true, migrated: false };
    }
    if (result.migrated) {
      persistSaveToStorage(result.state);
    }
    return {
      state: result.state,
      hasExistingSave: true,
      recovered: false,
      migrated: result.migrated,
    };
  } catch {
    return { state: createInitialState(), hasExistingSave: false, recovered: true, migrated: false };
  }
}

export function persistSaveToStorage(state: GameSaveState): void {
  try {
    const payload: GameSaveState = {
      ...state,
      schemaVersion: GAME_CONFIG.SAVE_SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(GAME_CONFIG.SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // 忽略隱私模式或配額限制造成的寫入錯誤
  }
}

export function clearSaveStorage(): void {
  try {
    window.localStorage.removeItem(GAME_CONFIG.SAVE_STORAGE_KEY);
  } catch {
    // 忽略錯誤
  }
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = window.atob(b64.trim());
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function exportSaveCode(state: GameSaveState, mode: 'base64' | 'json' = 'base64'): string {
  const payload: GameSaveState = {
    ...state,
    schemaVersion: GAME_CONFIG.SAVE_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
  };
  const json = JSON.stringify(payload);
  return mode === 'json' ? JSON.stringify(payload, null, 2) : utf8ToBase64(json);
}

export function importSaveCode(
  code: string
): { ok: true; state: GameSaveState; migrated: boolean } | { ok: false; error: string } {
  const trimmed = code.trim();
  if (!trimmed) {
    return { ok: false, error: '請先貼上存檔碼或 JSON 內容。' };
  }

  let jsonText = trimmed;
  if (!trimmed.startsWith('{')) {
    try {
      jsonText = base64ToUtf8(trimmed);
    } catch {
      return { ok: false, error: '無法解析存檔碼（Base64 格式錯誤）。' };
    }
  }

  try {
    const parsed = JSON.parse(jsonText);
    const result = migrateAndSanitizeSave(parsed);
    if (!result) {
      return { ok: false, error: '存檔結構不相容或缺少版本資訊，已放棄匯入。' };
    }
    return { ok: true, state: result.state, migrated: result.migrated };
  } catch {
    return { ok: false, error: 'JSON 內容損毀，請確認複製是否完整。' };
  }
}
