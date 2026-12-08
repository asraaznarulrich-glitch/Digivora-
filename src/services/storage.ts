import { SAVE_VERSION, STARTING_CAPITAL } from '../data/catalog';
import { SaveState } from '../types/game';

const STORAGE_KEY = 'digivora_tycoon_save_v1';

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

export function loadSaveState(): { state: SaveState; hasExistingSave: boolean; error: string | null } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: createInitialSaveState(), hasExistingSave: false, error: null };
    }
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    if (typeof parsed !== 'object' || parsed === null || typeof parsed.balance !== 'number') {
      return {
        state: createInitialSaveState(),
        hasExistingSave: false,
        error: 'Saved city data was invalid; started a fresh city.',
      };
    }

    const base = createInitialSaveState();
    const merged: SaveState = {
      ...base,
      ...parsed,
      buildings: Array.isArray(parsed.buildings) ? parsed.buildings : [],
      claimedMissions: Array.isArray(parsed.claimedMissions) ? parsed.claimedMissions : [],
      unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : [],
      audio: {
        ...base.audio,
        ...(parsed.audio || {}),
      },
      settings: {
        ...base.settings,
        ...(parsed.settings || {}),
      },
    };

    return {
      state: merged,
      hasExistingSave: merged.buildings.length > 0 || merged.totalCoinsEarned > 0 || merged.level > 1,
      error: null,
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
    const payload: SaveState = {
      ...state,
      lastSavedAt: Date.now(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearSaveState(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage quota / privacy mode errors gracefully
  }
}
