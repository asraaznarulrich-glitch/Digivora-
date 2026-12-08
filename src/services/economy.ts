import {
  ACHIEVEMENTS,
  BUILDING_BY_TYPE,
  MISSIONS,
  getBuildingLevelMultiplier,
  getXpForNextLevel,
} from '../data/catalog';
import {
  MissionDefinition,
  PlacedBuilding,
  SaveState,
} from '../types/game';

export interface CityMetrics {
  totalIncomePerSec: number;
  totalPopulation: number;
  synergyMultiplier: number; // e.g., 1.18 means +18% commercial boost
  totalPendingVault: number;
  readyBuildingCount: number;
}

export function computeSynergyMultiplier(buildings: PlacedBuilding[]): number {
  let bonusPct = 0;
  for (const b of buildings) {
    if (b.type === 'residential') {
      const cat = BUILDING_BY_TYPE[b.type];
      bonusPct += cat.synergyBonusPct + (b.level - 1) * 2;
    }
  }
  return 1 + Math.min(bonusPct, 150) / 100;
}

export function computeBuildingRates(
  building: PlacedBuilding,
  synergyMultiplier: number,
): { passivePerSec: number; vaultPayout: number; vaultCapacity: number } {
  const cat = BUILDING_BY_TYPE[building.type];
  const lvlMult = getBuildingLevelMultiplier(building.level);
  const effectiveMult = building.type === 'residential' ? lvlMult : lvlMult * synergyMultiplier;
  return {
    passivePerSec: Math.round(cat.basePassiveIncome * effectiveMult),
    vaultPayout: Math.round(cat.baseVaultPayout * effectiveMult),
    vaultCapacity: Math.round(cat.vaultCapacity * lvlMult),
  };
}

export function computeCityMetrics(buildings: PlacedBuilding[]): CityMetrics {
  const synergyMultiplier = computeSynergyMultiplier(buildings);
  let totalIncomePerSec = 0;
  let totalPopulation = 0;
  let totalPendingVault = 0;
  let readyBuildingCount = 0;

  for (const b of buildings) {
    const cat = BUILDING_BY_TYPE[b.type];
    const rates = computeBuildingRates(b, synergyMultiplier);
    totalIncomePerSec += rates.passivePerSec;
    if (cat.populationBonus > 0) {
      totalPopulation += cat.populationBonus * b.level;
    }
    totalPendingVault += Math.floor(b.storedRevenue);
    if (b.storedRevenue >= 15) {
      readyBuildingCount += 1;
    }
  }

  return {
    totalIncomePerSec,
    totalPopulation,
    synergyMultiplier,
    totalPendingVault,
    readyBuildingCount,
  };
}

export function applyXpAndLevelUp(
  currentLevel: number,
  currentXp: number,
  addedXp: number,
): { level: number; xp: number; leveledUp: boolean; levelsGained: number } {
  let level = currentLevel;
  let xp = currentXp + addedXp;
  let levelsGained = 0;

  while (xp >= getXpForNextLevel(level)) {
    xp -= getXpForNextLevel(level);
    level += 1;
    levelsGained += 1;
  }

  return {
    level,
    xp,
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}

export function getMissionProgress(
  mission: MissionDefinition,
  state: SaveState,
  incomePerSec: number,
): { current: number; target: number; completed: boolean; claimed: boolean } {
  const claimed = state.claimedMissions.includes(mission.id);
  let current = 0;

  switch (mission.targetType) {
    case 'total_buildings':
      current = state.buildings.length;
      break;
    case 'building_type':
      current = state.buildings.filter((b) => b.type === mission.requiredBuildingType).length;
      break;
    case 'max_building_level':
      current = state.buildings.reduce((max, b) => Math.max(max, b.level), 0);
      break;
    case 'income_per_sec':
      current = Math.floor(incomePerSec);
      break;
    case 'player_level':
      current = state.level;
      break;
    case 'total_collections':
      current = state.totalCollections;
      break;
  }

  return {
    current: Math.min(current, mission.targetValue),
    target: mission.targetValue,
    completed: current >= mission.targetValue,
    claimed,
  };
}

export function evaluateNewAchievements(state: SaveState): string[] {
  const newlyUnlocked: string[] = [];
  const has = (id: string) => state.unlockedAchievements.includes(id);

  if (!has('ach_founder') && state.buildings.length >= 1) {
    newlyUnlocked.push('ach_founder');
  }
  if (!has('ach_collector') && state.totalCollections >= 10) {
    newlyUnlocked.push('ach_collector');
  }
  if (!has('ach_renovator') && state.buildings.some((b) => b.level >= 5)) {
    newlyUnlocked.push('ach_renovator');
  }
  if (!has('ach_treasury') && state.totalCoinsEarned >= 50000) {
    newlyUnlocked.push('ach_treasury');
  }
  if (!has('ach_district') && state.buildings.length >= 10) {
    newlyUnlocked.push('ach_district');
  }
  if (!has('ach_full_city') && state.buildings.length >= 16) {
    newlyUnlocked.push('ach_full_city');
  }

  return newlyUnlocked.filter((id) => ACHIEVEMENTS.some((a) => a.id === id));
}

export function countClaimableMissions(state: SaveState, incomePerSec: number): number {
  let count = 0;
  for (const m of MISSIONS) {
    const prog = getMissionProgress(m, state, incomePerSec);
    if (prog.completed && !prog.claimed) {
      count += 1;
    }
  }
  return count;
}

export function formatCoins(value: number): string {
  const n = Math.floor(value);
  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(2)}M`;
  }
  return n.toLocaleString('en-US');
}
