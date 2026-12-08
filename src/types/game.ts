export type BuildingType =
  | 'shop'
  | 'residential'
  | 'restaurant'
  | 'office'
  | 'supermarket'
  | 'hotel'
  | 'tech_campus'
  | 'landmark_tower';

export type BuildingCategory = 'Commercial' | 'Residential' | 'Hospitality' | 'Corporate';

export interface BuildingCatalogItem {
  type: BuildingType;
  name: string;
  category: BuildingCategory;
  description: string;
  cost: number;
  unlockLevel: number;
  basePassiveIncome: number; // Coins per second at level 1
  baseVaultPayout: number; // Coins generated per vault cycle
  vaultCycleSeconds: number;
  vaultCapacity: number; // Max uncollected coins stored at level 1
  maxLevel: number;
  populationBonus: number;
  synergyBonusPct: number; // Commercial synergy bonus
  accentHex: string;
  xpOnBuild: number;
}

export interface PlotDefinition {
  id: string;
  index: number;
  gridX: number;
  gridZ: number;
  worldX: number;
  worldZ: number;
  district: 'North Quarter' | 'East Avenue' | 'South Promenade' | 'West Terrace';
  facingAngle: number;
}

export interface PlacedBuilding {
  id: string;
  plotId: string;
  type: BuildingType;
  level: number;
  builtAt: number;
  storedRevenue: number;
  cycleProgress: number;
  totalEarned: number;
}

export interface MissionDefinition {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
  targetType:
    | 'total_buildings'
    | 'building_type'
    | 'max_building_level'
    | 'income_per_sec'
    | 'player_level'
    | 'total_collections';
  requiredBuildingType?: BuildingType;
  targetValue: number;
}

export interface DailyMissionDefinition {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
  metric: 'actions' | 'collections' | 'coinsEarned';
  targetValue: number;
}

export interface DailyProgressState {
  dateKey: string; // YYYY-MM-DD
  actions: number; // constructions + upgrades today
  collections: number; // vault collections today
  coinsEarned: number; // coins earned today
  claimedIds: string[];
}

export interface CityStatisticsState {
  totalBuildingsBuilt: number;
  totalUpgrades: number;
  totalSpent: number;
  peakIncomePerSec: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
}

export interface AudioSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number;
  sfxVolume: number;
}

export interface GameSettings {
  autoCollect: boolean;
  showFloatingBadges: boolean;
  daylightMode: 'golden' | 'midday' | 'twilight';
  dayNightCycle: boolean;
}

export interface SaveState {
  version: number;
  balance: number;
  totalCoinsEarned: number;
  level: number;
  xp: number;
  buildings: PlacedBuilding[];
  claimedMissions: string[];
  unlockedAchievements: string[];
  totalCollections: number;
  daily: DailyProgressState;
  stats: CityStatisticsState;
  tutorialCompleted: boolean;
  audio: AudioSettings;
  settings: GameSettings;
  lastSavedAt: number;
}

export type GameScreenState = 'title' | 'playing';
export type ActiveModal = 'none' | 'missions' | 'settings' | 'pause' | 'achievements' | 'stats';

export interface ToastNotice {
  id: string;
  title: string;
  subtitle: string;
  tone: 'gold' | 'emerald' | 'info';
}
