export type BuildingType =
  | 'shop'
  | 'residential'
  | 'restaurant'
  | 'office'
  | 'supermarket'
  | 'hotel';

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
  synergyBonusPct: number; // Commercial synergy bonus if residential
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
  facingAngle: number; // Y rotation so entrances face the nearest road
}

export interface PlacedBuilding {
  id: string;
  plotId: string;
  type: BuildingType;
  level: number;
  builtAt: number;
  storedRevenue: number;
  cycleProgress: number; // 0 to 1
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

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
}

export interface AudioSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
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
  audio: AudioSettings;
  settings: GameSettings;
  lastSavedAt: number;
}

export type GameScreenState = 'title' | 'playing';
export type ActiveModal = 'none' | 'missions' | 'settings' | 'pause' | 'achievements';

export interface FloatingFeedback {
  id: string;
  worldX: number;
  worldY: number;
  worldZ: number;
  text: string;
  tone: 'gold' | 'emerald' | 'sky';
  createdAt: number;
}

export interface ToastNotice {
  id: string;
  title: string;
  subtitle: string;
  tone: 'gold' | 'emerald' | 'info';
}
