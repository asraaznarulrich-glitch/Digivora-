import {
  AchievementDefinition,
  BuildingCatalogItem,
  BuildingType,
  DailyMissionDefinition,
  MissionDefinition,
  PlotDefinition,
} from '../types/game';

export const STARTING_CAPITAL = 10000;
export const SAVE_VERSION = 1;

export const BUILDING_CATALOG: BuildingCatalogItem[] = [
  {
    type: 'shop',
    name: 'Small Shop',
    category: 'Commercial',
    description: 'Boutique corner storefront with steady foot traffic and quick cash cycles.',
    cost: 1500,
    unlockLevel: 1,
    basePassiveIncome: 18,
    baseVaultPayout: 120,
    vaultCycleSeconds: 10,
    vaultCapacity: 600,
    maxLevel: 5,
    populationBonus: 0,
    synergyBonusPct: 0,
    accentHex: '#D4AF37',
    xpOnBuild: 90,
  },
  {
    type: 'residential',
    name: 'Residential Block',
    category: 'Residential',
    description: 'Modern apartments that house citizens and boost nearby business revenue by +6%.',
    cost: 2200,
    unlockLevel: 1,
    basePassiveIncome: 24,
    baseVaultPayout: 150,
    vaultCycleSeconds: 12,
    vaultCapacity: 750,
    maxLevel: 5,
    populationBonus: 16,
    synergyBonusPct: 6,
    accentHex: '#3B82F6',
    xpOnBuild: 120,
  },
  {
    type: 'restaurant',
    name: 'Fine Restaurant',
    category: 'Hospitality',
    description: 'Upscale bistro with outdoor terrace seating and high-margin evening service.',
    cost: 4000,
    unlockLevel: 2,
    basePassiveIncome: 52,
    baseVaultPayout: 340,
    vaultCycleSeconds: 12,
    vaultCapacity: 1700,
    maxLevel: 5,
    populationBonus: 0,
    synergyBonusPct: 0,
    accentHex: '#F59E0B',
    xpOnBuild: 210,
  },
  {
    type: 'office',
    name: 'Office Tower',
    category: 'Corporate',
    description: 'Glass-clad corporate hub generating strong recurring enterprise leases.',
    cost: 7500,
    unlockLevel: 3,
    basePassiveIncome: 105,
    baseVaultPayout: 680,
    vaultCycleSeconds: 14,
    vaultCapacity: 3400,
    maxLevel: 5,
    populationBonus: 0,
    synergyBonusPct: 0,
    accentHex: '#0EA5E9',
    xpOnBuild: 360,
  },
  {
    type: 'supermarket',
    name: 'Supermarket',
    category: 'Commercial',
    description: 'High-volume urban market supplying the entire district with staple goods.',
    cost: 14000,
    unlockLevel: 4,
    basePassiveIncome: 205,
    baseVaultPayout: 1350,
    vaultCycleSeconds: 15,
    vaultCapacity: 6750,
    maxLevel: 5,
    populationBonus: 0,
    synergyBonusPct: 0,
    accentHex: '#10B981',
    xpOnBuild: 620,
  },
  {
    type: 'hotel',
    name: 'Grand Hotel',
    category: 'Hospitality',
    description: 'Flagship luxury skyline resort delivering premier city-wide returns.',
    cost: 26000,
    unlockLevel: 5,
    basePassiveIncome: 390,
    baseVaultPayout: 2600,
    vaultCycleSeconds: 16,
    vaultCapacity: 13000,
    maxLevel: 5,
    populationBonus: 0,
    synergyBonusPct: 0,
    accentHex: '#EAB308',
    xpOnBuild: 1100,
  },
  {
    type: 'tech_campus',
    name: 'Tech Campus',
    category: 'Corporate',
    description: 'Twin-pavilion R&D hub that adds skilled workforce and boosts business output by +8%.',
    cost: 48000,
    unlockLevel: 6,
    basePassiveIncome: 720,
    baseVaultPayout: 4800,
    vaultCycleSeconds: 18,
    vaultCapacity: 24000,
    maxLevel: 5,
    populationBonus: 36,
    synergyBonusPct: 8,
    accentHex: '#38BDF8',
    xpOnBuild: 1850,
  },
  {
    type: 'landmark_tower',
    name: 'Digivora Spire',
    category: 'Hospitality',
    description: 'Iconic gilded supertall observation landmark anchoring the entire metropolis.',
    cost: 90000,
    unlockLevel: 7,
    basePassiveIncome: 1450,
    baseVaultPayout: 9600,
    vaultCycleSeconds: 20,
    vaultCapacity: 48000,
    maxLevel: 5,
    populationBonus: 0,
    synergyBonusPct: 0,
    accentHex: '#F5C451',
    xpOnBuild: 3200,
  },
];

export const BUILDING_BY_TYPE: Record<BuildingType, BuildingCatalogItem> =
  BUILDING_CATALOG.reduce(
    (acc, item) => {
      acc[item.type] = item;
      return acc;
    },
    {} as Record<BuildingType, BuildingCatalogItem>,
  );

// 16 buildable city plots arranged in 4 quadrants around the Central City Plaza (0, 0).
const PLOT_COORDS: Array<{
  id: string;
  gx: number;
  gz: number;
  wx: number;
  wz: number;
  district: PlotDefinition['district'];
  facingAngle: number;
}> = [
  { id: 'plot-nw-1', gx: -1, gz: -1, wx: -9.2, wz: -9.2, district: 'North Quarter', facingAngle: 0 },
  { id: 'plot-nw-2', gx: -2, gz: -1, wx: -15.0, wz: -9.2, district: 'West Terrace', facingAngle: 0 },
  { id: 'plot-nw-3', gx: -1, gz: -2, wx: -9.2, wz: -15.0, district: 'North Quarter', facingAngle: Math.PI / 2 },
  { id: 'plot-nw-4', gx: -2, gz: -2, wx: -15.0, wz: -15.0, district: 'West Terrace', facingAngle: Math.PI },

  { id: 'plot-ne-1', gx: 1, gz: -1, wx: 9.2, wz: -9.2, district: 'North Quarter', facingAngle: 0 },
  { id: 'plot-ne-2', gx: 2, gz: -1, wx: 15.0, wz: -9.2, district: 'East Avenue', facingAngle: 0 },
  { id: 'plot-ne-3', gx: 1, gz: -2, wx: 9.2, wz: -15.0, district: 'North Quarter', facingAngle: -Math.PI / 2 },
  { id: 'plot-ne-4', gx: 2, gz: -2, wx: 15.0, wz: -15.0, district: 'East Avenue', facingAngle: Math.PI },

  { id: 'plot-sw-1', gx: -1, gz: 1, wx: -9.2, wz: 9.2, district: 'South Promenade', facingAngle: Math.PI },
  { id: 'plot-sw-2', gx: -2, gz: 1, wx: -15.0, wz: 9.2, district: 'West Terrace', facingAngle: Math.PI },
  { id: 'plot-sw-3', gx: -1, gz: 2, wx: -9.2, wz: 15.0, district: 'South Promenade', facingAngle: Math.PI / 2 },
  { id: 'plot-sw-4', gx: -2, gz: 2, wx: -15.0, wz: 15.0, district: 'West Terrace', facingAngle: 0 },

  { id: 'plot-se-1', gx: 1, gz: 1, wx: 9.2, wz: 9.2, district: 'South Promenade', facingAngle: Math.PI },
  { id: 'plot-se-2', gx: 2, gz: 1, wx: 15.0, wz: 9.2, district: 'East Avenue', facingAngle: Math.PI },
  { id: 'plot-se-3', gx: 1, gz: 2, wx: 9.2, wz: 15.0, district: 'South Promenade', facingAngle: -Math.PI / 2 },
  { id: 'plot-se-4', gx: 2, gz: 2, wx: 15.0, wz: 15.0, district: 'East Avenue', facingAngle: 0 },
];

export const CITY_PLOTS: PlotDefinition[] = PLOT_COORDS.map((p, index) => ({
  id: p.id,
  index,
  gridX: p.gx,
  gridZ: p.gz,
  worldX: p.wx,
  worldZ: p.wz,
  district: p.district,
  facingAngle: p.facingAngle,
}));

export const PLOT_BY_ID: Record<string, PlotDefinition> = CITY_PLOTS.reduce(
  (acc, p) => {
    acc[p.id] = p;
    return acc;
  },
  {} as Record<string, PlotDefinition>,
);

export const DAILY_MISSIONS: DailyMissionDefinition[] = [
  {
    id: 'daily_builder',
    title: 'Daily Construction',
    description: 'Construct or upgrade 2 properties today.',
    rewardCoins: 1800,
    rewardXp: 160,
    metric: 'actions',
    targetValue: 2,
  },
  {
    id: 'daily_collector',
    title: 'Daily Harvest',
    description: 'Collect property vault revenue 5 times today.',
    rewardCoins: 2200,
    rewardXp: 200,
    metric: 'collections',
    targetValue: 5,
  },
  {
    id: 'daily_revenue',
    title: 'Daily Treasury Target',
    description: 'Generate 6,000 Coins in city earnings today.',
    rewardCoins: 3000,
    rewardXp: 280,
    metric: 'coinsEarned',
    targetValue: 6000,
  },
];

export const MISSIONS: MissionDefinition[] = [
  {
    id: 'm_first_shop',
    title: 'Grand Opening',
    description: 'Construct your first Small Shop on any open city plot.',
    rewardCoins: 1000,
    rewardXp: 110,
    targetType: 'building_type',
    requiredBuildingType: 'shop',
    targetValue: 1,
  },
  {
    id: 'm_housing',
    title: 'Welcome Citizens',
    description: 'Construct 2 Residential Blocks to boost district synergy.',
    rewardCoins: 1800,
    rewardXp: 180,
    targetType: 'building_type',
    requiredBuildingType: 'residential',
    targetValue: 2,
  },
  {
    id: 'm_collector',
    title: 'Cash Flow Routine',
    description: 'Collect vault revenue from your properties 4 times.',
    rewardCoins: 1500,
    rewardXp: 160,
    targetType: 'total_collections',
    targetValue: 4,
  },
  {
    id: 'm_restaurant',
    title: 'Culinary Anchor',
    description: 'Reach Level 2 and open a Fine Restaurant.',
    rewardCoins: 2800,
    rewardXp: 240,
    targetType: 'building_type',
    requiredBuildingType: 'restaurant',
    targetValue: 1,
  },
  {
    id: 'm_upgrade_2',
    title: 'Prime Renovation',
    description: 'Upgrade any property to Level 3.',
    rewardCoins: 3500,
    rewardXp: 300,
    targetType: 'max_building_level',
    targetValue: 3,
  },
  {
    id: 'm_office',
    title: 'Corporate Skyline',
    description: 'Construct an Office Tower in the business district.',
    rewardCoins: 5000,
    rewardXp: 420,
    targetType: 'building_type',
    requiredBuildingType: 'office',
    targetValue: 1,
  },
  {
    id: 'm_supermarket',
    title: 'Market Dominance',
    description: 'Construct a Supermarket to supply the growing city.',
    rewardCoins: 9000,
    rewardXp: 700,
    targetType: 'building_type',
    requiredBuildingType: 'supermarket',
    targetValue: 1,
  },
  {
    id: 'm_hotel',
    title: 'Hospitality Mogul',
    description: 'Construct the flagship Grand Hotel.',
    rewardCoins: 16000,
    rewardXp: 1200,
    targetType: 'building_type',
    requiredBuildingType: 'hotel',
    targetValue: 1,
  },
  {
    id: 'm_tech_campus',
    title: 'Innovation Hub',
    description: 'Reach Level 6 and establish a Tech Campus.',
    rewardCoins: 28000,
    rewardXp: 1900,
    targetType: 'building_type',
    requiredBuildingType: 'tech_campus',
    targetValue: 1,
  },
  {
    id: 'm_landmark_spire',
    title: 'Metropolis Crown',
    description: 'Reach Level 7 and raise the Digivora Spire.',
    rewardCoins: 55000,
    rewardXp: 3200,
    targetType: 'building_type',
    requiredBuildingType: 'landmark_tower',
    targetValue: 1,
  },
];

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'ach_founder',
    title: 'City Founder',
    description: 'Place your very first building in Digivora.',
  },
  {
    id: 'ach_collector',
    title: 'Vault Master',
    description: 'Harvest property revenue 10 times.',
  },
  {
    id: 'ach_renovator',
    title: 'Master Developer',
    description: 'Upgrade any building to its maximum Level 5.',
  },
  {
    id: 'ach_treasury',
    title: 'Golden Treasury',
    description: 'Accumulate 50,000 Coins in total lifetime earnings.',
  },
  {
    id: 'ach_tycoon_250k',
    title: 'Executive Fortune',
    description: 'Accumulate 250,000 Coins in total lifetime earnings.',
  },
  {
    id: 'ach_income_1k',
    title: 'Economic Powerhouse',
    description: 'Achieve 1,000 Coins per second in passive city income.',
  },
  {
    id: 'ach_district',
    title: 'Thriving Metropolis',
    description: 'Develop at least 10 city plots simultaneously.',
  },
  {
    id: 'ach_full_city',
    title: 'Master Urbanist',
    description: 'Build on all 16 plots around the Central Plaza.',
  },
  {
    id: 'ach_tech',
    title: 'Silicon Plaza',
    description: 'Construct a Tech Campus in your city.',
  },
  {
    id: 'ach_spire',
    title: 'Skyline Legend',
    description: 'Construct the iconic Digivora Spire landmark.',
  },
];

export function getXpForNextLevel(level: number): number {
  return Math.floor(200 * Math.pow(1.62, level - 1));
}

export function getUpgradeCost(type: BuildingType, currentLevel: number): number {
  const item = BUILDING_BY_TYPE[type];
  return Math.round(item.cost * 0.65 * Math.pow(1.55, currentLevel - 1));
}

export function getSellRefund(type: BuildingType, currentLevel: number): number {
  const item = BUILDING_BY_TYPE[type];
  let totalInvested = item.cost;
  for (let lvl = 1; lvl < currentLevel; lvl++) {
    totalInvested += getUpgradeCost(type, lvl);
  }
  return Math.round(totalInvested * 0.6);
}

export function getBuildingLevelMultiplier(level: number): number {
  return 1 + (level - 1) * 0.55;
}
