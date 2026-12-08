import {
  ACHIEVEMENTS,
  BUILDING_BY_TYPE,
  DAILY_MISSIONS,
  MISSIONS,
  PLOT_BY_ID,
  SAVE_VERSION,
  STARTING_CAPITAL,
} from '../data/catalog';
import {
  BuildingType,
  DailyProgressState,
  GameSettings,
  PlacedBuilding,
  SaveState,
} from '../types/game';

const STORAGE_KEY = 'digivora_tycoon_save_v1';
const ENVELOPE_SCHEMA_VERSION = 2;
const MAX_SAFE_COINS = 1_000_000_000_000;

export interface SaveEnvelope {
  schemaVersion: number;
  checksum: string;
  updatedAt: number;
  data: SaveState;
}

const VALID_BUILDING_TYPES = new Set<string>(Object.keys(BUILDING_BY_TYPE));
const VALID_MISSION_IDS = new Set<string>(MISSIONS.map((m) => m.id));
const VALID_DAILY_IDS = new Set<string>(DAILY_MISSIONS.map((d) => d.id));
const VALID_ACHIEVEMENT_IDS = new Set<string>(ACHIEVEMENTS.map((a) => a.id));
const VALID_LIGHT_MODES = new Set<GameSettings['daylightMode']>(['golden', 'midday', 'twilight']);

export function getTodayDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createInitialDailyState(): DailyProgressState {
  return {
    dateKey: getTodayDateKey(),
    actions: 0,
    collections: 0,
    coinsEarned: 0,
    claimedIds: [],
  };
}

export function createInitialSaveState(): SaveState {
  return {
    version: SAVE_VERSION,
    balance: STARTING_CAPITAL,
    totalCoinsEarned: 0,
    level: 1,
    xp: 0,
    buildings: [],
    claimedMissions: [],
    unlockedAchievements: [],
    totalCollections: 0,
    daily: createInitialDailyState(),
    stats: {
      totalBuildingsBuilt: 0,
      totalUpgrades: 0,
      totalSpent: 0,
      peakIncomePerSec: 0,
    },
    tutorialCompleted: false,
    audio: {
      musicEnabled: true,
      sfxEnabled: true,
      musicVolume: 0.35,
      sfxVolume: 0.65,
    },
    settings: {
      autoCollect: false,
      showFloatingBadges: true,
      daylightMode: 'golden',
      dayNightCycle: true,
    },
    lastSavedAt: Date.now(),
  };
}

export function refreshDailyIfNeeded(daily: DailyProgressState): DailyProgressState {
  const today = getTodayDateKey();
  if (daily.dateKey !== today) {
    return createInitialDailyState();
  }
  return daily;
}

function clampFinite(value: unknown, fallback: number, min = 0, max = MAX_SAFE_COINS): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function clampInt(value: unknown, fallback: number, min = 0, max = MAX_SAFE_COINS): number {
  return Math.floor(clampFinite(value, fallback, min, max));
}

function uniqueValidStrings(list: unknown, allowedSet: Set<string>): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    if (typeof item === 'string' && allowedSet.has(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

/**
 * Deterministic 64-bit FNV-1a checksum to detect accidental corruption or manual tampering
 * in localStorage or exported JSON backups.
 */
export function computeSaveChecksum(data: SaveState): string {
  const serialized = JSON.stringify(data);
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < serialized.length; i++) {
    const c = serialized.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Sanitizes any parsed save payload using explicit field whitelisting and bounds checks,
 * preventing NaN propagation, invalid plot/building references, or prototype pollution.
 */
export function sanitizeSaveState(raw: unknown): SaveState | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return null;
  }
  const parsed = raw as Record<string, unknown>;
  if (typeof parsed.balance !== 'number' || !Number.isFinite(parsed.balance)) {
    return null;
  }

  const base = createInitialSaveState();

  // Sanitize placed buildings & deduplicate occupied plots
  const seenPlots = new Set<string>();
  const buildings: PlacedBuilding[] = [];
  if (Array.isArray(parsed.buildings)) {
    for (const entry of parsed.buildings) {
      if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
      const b = entry as Record<string, unknown>;
      if (typeof b.plotId !== 'string' || !PLOT_BY_ID[b.plotId]) continue;
      if (seenPlots.has(b.plotId)) continue;
      if (typeof b.type !== 'string' || !VALID_BUILDING_TYPES.has(b.type)) continue;

      const buildingType = b.type as BuildingType;
      const cat = BUILDING_BY_TYPE[buildingType];
      seenPlots.add(b.plotId);

      buildings.push({
        id:
          typeof b.id === 'string' && b.id.length > 0 && b.id.length <= 64
            ? b.id
            : `bld_${b.plotId}`,
        plotId: b.plotId,
        type: buildingType,
        level: clampInt(b.level, 1, 1, cat.maxLevel),
        builtAt: clampInt(b.builtAt, Date.now(), 0, Date.now() + 86_400_000),
        storedRevenue: clampFinite(b.storedRevenue, 0, 0, cat.vaultCapacity * 10),
        cycleProgress: clampFinite(b.cycleProgress, 0, 0, 1),
        totalEarned: clampFinite(b.totalEarned, 0, 0, MAX_SAFE_COINS),
      });
    }
  }

  const rawDaily =
    typeof parsed.daily === 'object' && parsed.daily !== null && !Array.isArray(parsed.daily)
      ? (parsed.daily as Record<string, unknown>)
      : {};

  const dailyCandidate: DailyProgressState = {
    dateKey:
      typeof rawDaily.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rawDaily.dateKey)
        ? rawDaily.dateKey
        : getTodayDateKey(),
    actions: clampInt(rawDaily.actions, 0),
    collections: clampInt(rawDaily.collections, 0),
    coinsEarned: clampFinite(rawDaily.coinsEarned, 0),
    claimedIds: uniqueValidStrings(rawDaily.claimedIds, VALID_DAILY_IDS),
  };

  const rawStats =
    typeof parsed.stats === 'object' && parsed.stats !== null && !Array.isArray(parsed.stats)
      ? (parsed.stats as Record<string, unknown>)
      : {};

  const existingSpent = buildings.reduce((acc, b) => acc + BUILDING_BY_TYPE[b.type].cost, 0);

  const rawAudio =
    typeof parsed.audio === 'object' && parsed.audio !== null && !Array.isArray(parsed.audio)
      ? (parsed.audio as Record<string, unknown>)
      : {};

  const rawSettings =
    typeof parsed.settings === 'object' &&
    parsed.settings !== null &&
    !Array.isArray(parsed.settings)
      ? (parsed.settings as Record<string, unknown>)
      : {};

  const daylightMode =
    typeof rawSettings.daylightMode === 'string' &&
    VALID_LIGHT_MODES.has(rawSettings.daylightMode as GameSettings['daylightMode'])
      ? (rawSettings.daylightMode as GameSettings['daylightMode'])
      : base.settings.daylightMode;

  return {
    version: SAVE_VERSION,
    balance: clampFinite(parsed.balance, base.balance),
    totalCoinsEarned: clampFinite(parsed.totalCoinsEarned, 0),
    level: clampInt(parsed.level, 1, 1, 999),
    xp: clampInt(parsed.xp, 0),
    buildings,
    claimedMissions: uniqueValidStrings(parsed.claimedMissions, VALID_MISSION_IDS),
    unlockedAchievements: uniqueValidStrings(parsed.unlockedAchievements, VALID_ACHIEVEMENT_IDS),
    totalCollections: clampInt(parsed.totalCollections, 0),
    daily: refreshDailyIfNeeded(dailyCandidate),
    stats: {
      totalBuildingsBuilt: clampInt(rawStats.totalBuildingsBuilt, buildings.length),
      totalUpgrades: clampInt(
        rawStats.totalUpgrades,
        buildings.reduce((sum, b) => sum + Math.max(0, b.level - 1), 0),
      ),
      totalSpent: clampFinite(rawStats.totalSpent, existingSpent),
      peakIncomePerSec: clampFinite(rawStats.peakIncomePerSec, 0),
    },
    tutorialCompleted:
      typeof parsed.tutorialCompleted === 'boolean'
        ? parsed.tutorialCompleted
        : buildings.length > 0,
    audio: {
      musicEnabled:
        typeof rawAudio.musicEnabled === 'boolean'
          ? rawAudio.musicEnabled
          : base.audio.musicEnabled,
      sfxEnabled:
        typeof rawAudio.sfxEnabled === 'boolean' ? rawAudio.sfxEnabled : base.audio.sfxEnabled,
      musicVolume: clampFinite(rawAudio.musicVolume, base.audio.musicVolume, 0, 1),
      sfxVolume: clampFinite(rawAudio.sfxVolume, base.audio.sfxVolume, 0, 1),
    },
    settings: {
      autoCollect:
        typeof rawSettings.autoCollect === 'boolean'
          ? rawSettings.autoCollect
          : base.settings.autoCollect,
      showFloatingBadges:
        typeof rawSettings.showFloatingBadges === 'boolean'
          ? rawSettings.showFloatingBadges
          : base.settings.showFloatingBadges,
      daylightMode,
      dayNightCycle:
        typeof rawSettings.dayNightCycle === 'boolean'
          ? rawSettings.dayNightCycle
          : base.settings.dayNightCycle,
    },
    lastSavedAt: clampInt(parsed.lastSavedAt, Date.now()),
  };
}

export function createSaveEnvelope(state: SaveState): SaveEnvelope {
  const clean = sanitizeSaveState(state) ?? createInitialSaveState();
  const stamped: SaveState = { ...clean, lastSavedAt: Date.now() };
  return {
    schemaVersion: ENVELOPE_SCHEMA_VERSION,
    checksum: computeSaveChecksum(stamped),
    updatedAt: stamped.lastSavedAt,
    data: stamped,
  };
}

function unwrapAndValidate(parsed: unknown): {
  state: SaveState | null;
  integrityWarning: string | null;
} {
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { state: null, integrityWarning: null };
  }
  const obj = parsed as Record<string, unknown>;

  // Version 2 signed envelope
  if (obj.schemaVersion === ENVELOPE_SCHEMA_VERSION && obj.data && typeof obj.checksum === 'string') {
    const sanitized = sanitizeSaveState(obj.data);
    if (!sanitized) return { state: null, integrityWarning: null };

    // Verify checksum against exact stored data before timestamp/daily mutation
    const rawData = obj.data as SaveState;
    const expected = computeSaveChecksum(rawData);
    if (expected !== obj.checksum) {
      return {
        state: sanitized,
        integrityWarning: 'Save integrity mismatch detected; validated and sanitized city data.',
      };
    }
    return { state: sanitized, integrityWarning: null };
  }

  // Backward-compatible legacy v1 SaveState upgrade
  const legacySanitized = sanitizeSaveState(obj);
  return { state: legacySanitized, integrityWarning: null };
}

export function loadSaveState(): { state: SaveState; hasExistingSave: boolean; error: string | null } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: createInitialSaveState(), hasExistingSave: false, error: null };
    }
    const parsed: unknown = JSON.parse(raw);
    const { state, integrityWarning } = unwrapAndValidate(parsed);
    if (!state) {
      return {
        state: createInitialSaveState(),
        hasExistingSave: false,
        error: 'Saved city data was invalid; started a fresh city.',
      };
    }

    return {
      state,
      hasExistingSave: state.buildings.length > 0 || state.totalCoinsEarned > 0 || state.level > 1,
      error: integrityWarning,
    };
  } catch {
    return {
      state: createInitialSaveState(),
      hasExistingSave: false,
      error: 'Unable to read local storage; using session progress.',
    };
  }
}

export function persistSaveState(state: SaveState): boolean {
  try {
    const envelope = createSaveEnvelope(state);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

export function exportSaveBackupJson(state: SaveState): string {
  const envelope = createSaveEnvelope(state);
  return JSON.stringify(envelope, null, 2);
}

export function importSaveBackupJson(rawJson: string): {
  state: SaveState | null;
  error: string | null;
} {
  try {
    if (rawJson.length > 512 * 1024) {
      return { state: null, error: 'Backup file exceeds maximum allowed size (512 KB).' };
    }
    const parsed: unknown = JSON.parse(rawJson);
    const { state, integrityWarning } = unwrapAndValidate(parsed);
    if (!state) {
      return { state: null, error: 'Invalid DIGIVORA TYCOON backup file format.' };
    }
    if (integrityWarning) {
      return {
        state: null,
        error: 'Backup checksum verification failed. Import aborted to protect city state.',
      };
    }
    persistSaveState(state);
    return { state, error: null };
  } catch {
    return { state: null, error: 'Could not parse backup JSON file.' };
  }
}

export function clearSaveState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}
