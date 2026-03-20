export type SectId = 'qingyun' | 'chiyan' | 'xuanshuang';
export type RealmId = 'qi' | 'foundation' | 'golden' | 'nascent';
export type BeastId = 'qingluan' | 'yanhu' | 'xuangui' | 'baize';
export type ArtifactId =
  | 'qingfeng-sword'
  | 'chixiao-gourd'
  | 'taixu-seal'
  | 'xuanwu-armor'
  | 'zhaogu-mirror'
  | 'jiuzhuan-lotus';
export type ArtifactSlot = 'weapon' | 'relic';
export type ArtifactTier = 'common' | 'spirit' | 'immortal';
export type ZoneId = 'yunze' | 'chiyan' | 'xuantian';
export type ResourceKey = 'spiritStone' | 'cultivationPill' | 'beastFood' | 'mysticIron' | 'soulCrystal';
export type BattleActionType = 'attack' | 'skill' | 'guard' | 'pill';
export type BattleActor = 'player' | 'enemy' | 'beast' | 'system';

export interface Stats {
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
}

export interface Resources {
  spiritStone: number;
  cultivationPill: number;
  beastFood: number;
  mysticIron: number;
  soulCrystal: number;
}

export interface SectSkill {
  name: string;
  description: string;
}

export interface SectConfig {
  id: SectId;
  name: string;
  theme: string;
  baseStats: Stats;
  skill: SectSkill;
}

export interface RealmConfig {
  id: RealmId;
  name: string;
  maxLevel: number;
  breakthroughExp: number;
  breakthroughBonus: Stats;
}

export interface BeastTemplate {
  id: BeastId;
  name: string;
  rarity: 'rare' | 'epic';
  baseStats: Partial<Stats>;
  passiveText: string;
  assistSkill: {
    name: string;
    description: string;
  };
}

export interface BeastInstance {
  id: BeastId;
  level: number;
  exp: number;
  star: number;
}

export interface ArtifactTemplate {
  id: ArtifactId;
  name: string;
  slot: ArtifactSlot;
  tier: ArtifactTier;
  passiveName: string;
  passiveText: string;
}

export interface ArtifactInstance {
  id: ArtifactId;
  level: number;
  owned: boolean;
}

export interface EnemyRewardTable {
  spiritStone: [number, number];
  cultivationPill: [number, number];
  beastFood: [number, number];
  mysticIron: [number, number];
  soulCrystal: [number, number];
  beastShard: {
    id: BeastId;
    amount: [number, number];
  };
  artifactShard: {
    id: ArtifactId;
    amount: [number, number];
  };
  beastExp: [number, number];
}

export interface EnemyConfig {
  id: string;
  zoneId: ZoneId;
  name: string;
  title: string;
  tier: 'normal' | 'boss';
  stats: Stats;
  reward: EnemyRewardTable;
  skill?: {
    name: string;
    description: string;
  };
}

export interface ZoneConfig {
  id: ZoneId;
  name: string;
  description: string;
  normalEnemyIds: string[];
  bossEnemyId: string;
}

export interface RewardBundle {
  resources: Resources;
  beastShards: Partial<Record<BeastId, number>>;
  artifactShards: Partial<Record<ArtifactId, number>>;
  beastExp: number;
  unlockedZoneId?: ZoneId;
}

export interface Player {
  name: string;
  sectId: SectId;
  realm: RealmId;
  level: number;
  cultivationExp: number;
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  spd: number;
  critRate: number;
  resources: Resources;
}

export interface ProgressState {
  unlockedZoneIndex: number;
  defeatedBosses: ZoneId[];
}

export interface GameState {
  player: Player;
  ownedBeasts: BeastInstance[];
  beastShards: Partial<Record<BeastId, number>>;
  activeBeastId: BeastId | null;
  artifacts: ArtifactInstance[];
  artifactShards: Partial<Record<ArtifactId, number>>;
  equippedArtifacts: Partial<Record<ArtifactSlot, ArtifactId>>;
  progress: ProgressState;
  lastUpdatedAt: number;
}

export interface DerivedStats extends Stats {
  currentHp: number;
  battlePower: number;
  beastAssistChance: number;
  skillBonus: number;
  openingShield: number;
}

export interface BattleActionLog {
  actor: BattleActor;
  text: string;
}

export interface BattleStatus {
  burnTurns: number;
  frozenTurns: number;
  guard: boolean;
  shield: number;
}

export interface BattleState {
  enemy: EnemyConfig;
  playerHp: number;
  enemyHp: number;
  playerStatus: BattleStatus;
  enemyStatus: BattleStatus;
  turn: number;
  logs: BattleActionLog[];
  finished: boolean;
  winner: 'player' | 'enemy' | null;
  reward?: RewardBundle;
  enemySkillUsed: boolean;
  pillsUsed: number;
}

export interface BattleContext {
  sectId: SectId;
  player: DerivedStats;
  activeBeast: BeastInstance | null;
  equippedArtifacts: ArtifactInstance[];
  availablePills: number;
  progress: ProgressState;
}
