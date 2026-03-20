import {
  ARTIFACT_SHARD_REQUIREMENT,
  ARTIFACTS,
  BEAST_SHARD_REQUIREMENT,
  BEASTS,
  ENEMIES,
  REALMS,
  SECTS,
  ZONES
} from './constants';
import type {
  ArtifactId,
  ArtifactInstance,
  ArtifactSlot,
  ArtifactTemplate,
  BattleActionLog,
  BattleActionType,
  BattleContext,
  BattleState,
  BeastId,
  BeastInstance,
  BeastTemplate,
  DerivedStats,
  EnemyConfig,
  GameState,
  ProgressState,
  RealmConfig,
  RealmId,
  Resources,
  RewardBundle,
  SectId,
  Stats,
  ZoneId
} from './types';

const realmMap = new Map(REALMS.map((realm) => [realm.id, realm]));
const sectMap = new Map(SECTS.map((sect) => [sect.id, sect]));
const beastMap = new Map(BEASTS.map((beast) => [beast.id, beast]));
const artifactMap = new Map(ARTIFACTS.map((artifact) => [artifact.id, artifact]));
const enemyMap = new Map(ENEMIES.map((enemy) => [enemy.id, enemy]));
const zoneMap = new Map(ZONES.map((zone) => [zone.id, zone]));

const LEVEL_GROWTH: Stats = {
  maxHp: 14,
  atk: 5,
  def: 4,
  spd: 2,
  critRate: 0.005
};

const tierOrder: Record<ArtifactTemplate['tier'], number> = {
  common: 1,
  spirit: 2,
  immortal: 3
};

export function emptyResources(): Resources {
  return {
    spiritStone: 0,
    cultivationPill: 0,
    beastFood: 0,
    mysticIron: 0,
    soulCrystal: 0
  };
}

function addResources(base: Resources, bonus: Resources): Resources {
  return {
    spiritStone: base.spiritStone + bonus.spiritStone,
    cultivationPill: base.cultivationPill + bonus.cultivationPill,
    beastFood: base.beastFood + bonus.beastFood,
    mysticIron: base.mysticIron + bonus.mysticIron,
    soulCrystal: base.soulCrystal + bonus.soulCrystal
  };
}

function spendResources(base: Resources, cost: Partial<Resources>): Resources {
  return {
    spiritStone: base.spiritStone - (cost.spiritStone ?? 0),
    cultivationPill: base.cultivationPill - (cost.cultivationPill ?? 0),
    beastFood: base.beastFood - (cost.beastFood ?? 0),
    mysticIron: base.mysticIron - (cost.mysticIron ?? 0),
    soulCrystal: base.soulCrystal - (cost.soulCrystal ?? 0)
  };
}

function scaleFromBase(base: number | undefined, level: number, star: number): number {
  if (!base) {
    return 0;
  }

  return Math.round(base + level * 1.8 + (star - 1) * 4);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getRealmConfig(realmId: RealmId): RealmConfig {
  return realmMap.get(realmId) ?? REALMS[0];
}

export function getSectConfig(sectId: SectId) {
  return sectMap.get(sectId) ?? SECTS[0];
}

export function getEnemyById(enemyId: string): EnemyConfig {
  const enemy = enemyMap.get(enemyId);
  if (!enemy) {
    throw new Error(`Unknown enemy: ${enemyId}`);
  }

  return enemy;
}

export function getZoneById(zoneId: ZoneId) {
  const zone = zoneMap.get(zoneId);
  if (!zone) {
    throw new Error(`Unknown zone: ${zoneId}`);
  }

  return zone;
}

export function getBeastTemplate(beastId: BeastId): BeastTemplate {
  const beast = beastMap.get(beastId);
  if (!beast) {
    throw new Error(`Unknown beast: ${beastId}`);
  }

  return beast;
}

export function getArtifactTemplate(artifactId: ArtifactId): ArtifactTemplate {
  const artifact = artifactMap.get(artifactId);
  if (!artifact) {
    throw new Error(`Unknown artifact: ${artifactId}`);
  }

  return artifact;
}

export function createNewGame(name: string, sectId: SectId): GameState {
  const sect = getSectConfig(sectId);
  const initialResources: Resources = {
    spiritStone: 80,
    cultivationPill: 3,
    beastFood: 6,
    mysticIron: 4,
    soulCrystal: 2
  };

  return {
    player: {
      name: name.trim() || '无名散修',
      sectId,
      realm: 'qi',
      level: 1,
      cultivationExp: 0,
      hp: sect.baseStats.maxHp,
      maxHp: sect.baseStats.maxHp,
      atk: sect.baseStats.atk,
      def: sect.baseStats.def,
      spd: sect.baseStats.spd,
      critRate: sect.baseStats.critRate,
      resources: initialResources
    },
    ownedBeasts: [],
    beastShards: {},
    activeBeastId: null,
    artifacts: ARTIFACTS.map((artifact) => ({ id: artifact.id, level: 0, owned: false })),
    artifactShards: {},
    equippedArtifacts: {},
    progress: {
      unlockedZoneIndex: 0,
      defeatedBosses: []
    },
    lastUpdatedAt: Date.now()
  };
}

export function normalizeGameState(raw: GameState): GameState {
  return {
    ...raw,
    beastShards: raw.beastShards ?? {},
    artifactShards: raw.artifactShards ?? {},
    ownedBeasts: raw.ownedBeasts ?? [],
    activeBeastId: raw.activeBeastId ?? null,
    artifacts:
      raw.artifacts?.length
        ? ARTIFACTS.map((artifact) => raw.artifacts.find((item) => item.id === artifact.id) ?? { id: artifact.id, level: 0, owned: false })
        : ARTIFACTS.map((artifact) => ({ id: artifact.id, level: 0, owned: false })),
    equippedArtifacts: raw.equippedArtifacts ?? {},
    progress: {
      unlockedZoneIndex: raw.progress?.unlockedZoneIndex ?? 0,
      defeatedBosses: raw.progress?.defeatedBosses ?? []
    },
    player: {
      ...raw.player,
      resources: {
        ...emptyResources(),
        ...raw.player.resources
      }
    },
    lastUpdatedAt: raw.lastUpdatedAt ?? Date.now()
  };
}

export function getExpToNextLevel(level: number, realmId: RealmId): number {
  const realmIndex = REALMS.findIndex((realm) => realm.id === realmId);
  return 48 + level * 18 + realmIndex * 16;
}

function applyLevelUp(player: GameState['player']): GameState['player'] {
  const nextMaxHp = player.maxHp + LEVEL_GROWTH.maxHp;
  return {
    ...player,
    level: player.level + 1,
    maxHp: nextMaxHp,
    hp: nextMaxHp,
    atk: player.atk + LEVEL_GROWTH.atk,
    def: player.def + LEVEL_GROWTH.def,
    spd: player.spd + LEVEL_GROWTH.spd,
    critRate: clamp(player.critRate + LEVEL_GROWTH.critRate, 0, 0.65)
  };
}

export function cultivate(game: GameState, rng: () => number = Math.random): GameState {
  let player = { ...game.player };
  const expGain = 36 + Math.floor(rng() * 18) + player.level * 2;
  const realm = getRealmConfig(player.realm);
  let exp = player.cultivationExp + expGain;

  while (player.level < realm.maxLevel) {
    const needed = getExpToNextLevel(player.level, player.realm);
    if (exp < needed) {
      break;
    }

    exp -= needed;
    player = applyLevelUp(player);
  }

  player.cultivationExp = player.level >= realm.maxLevel ? Math.min(exp, realm.breakthroughExp) : exp;
  player.hp = player.maxHp;

  return {
    ...game,
    player,
    lastUpdatedAt: Date.now()
  };
}

export function canBreakthrough(player: GameState['player']): boolean {
  const realm = getRealmConfig(player.realm);
  if (player.realm === 'nascent') {
    return false;
  }

  return player.level >= realm.maxLevel && player.cultivationExp >= realm.breakthroughExp;
}

export function breakthrough(game: GameState): GameState {
  const player = { ...game.player };
  if (!canBreakthrough(player)) {
    return game;
  }

  const currentRealmIndex = REALMS.findIndex((realm) => realm.id === player.realm);
  const nextRealm = REALMS[currentRealmIndex + 1];
  const bonus = getRealmConfig(player.realm).breakthroughBonus;
  const nextMaxHp = player.maxHp + bonus.maxHp;

  return {
    ...game,
    player: {
      ...player,
      realm: nextRealm.id,
      level: 1,
      cultivationExp: 0,
      maxHp: nextMaxHp,
      hp: nextMaxHp,
      atk: player.atk + bonus.atk,
      def: player.def + bonus.def,
      spd: player.spd + bonus.spd,
      critRate: clamp(player.critRate + bonus.critRate, 0, 0.8)
    },
    lastUpdatedAt: Date.now()
  };
}

function getOwnedBeast(game: GameState, beastId: BeastId): BeastInstance | undefined {
  return game.ownedBeasts.find((beast) => beast.id === beastId);
}

function getOwnedArtifact(game: GameState, artifactId: ArtifactId): ArtifactInstance | undefined {
  return game.artifacts.find((artifact) => artifact.id === artifactId);
}

function getBeastExpToNextLevel(level: number): number {
  return 18 + level * 12;
}

function applyBeastExp(beast: BeastInstance, expGain: number): BeastInstance {
  let exp = beast.exp + expGain;
  let level = beast.level;
  while (level < 10) {
    const needed = getBeastExpToNextLevel(level);
    if (exp < needed) {
      break;
    }
    exp -= needed;
    level += 1;
  }

  return {
    ...beast,
    level,
    exp: level >= 10 ? 0 : exp
  };
}

function withUpdatedBeast(game: GameState, beastId: BeastId, updater: (beast: BeastInstance) => BeastInstance): GameState {
  return {
    ...game,
    ownedBeasts: game.ownedBeasts.map((beast) => (beast.id === beastId ? updater(beast) : beast)),
    lastUpdatedAt: Date.now()
  };
}

export function summonBeast(game: GameState, beastId: BeastId): GameState {
  if (getOwnedBeast(game, beastId)) {
    return game;
  }

  const need = BEAST_SHARD_REQUIREMENT[beastId];
  const currentShards = game.beastShards[beastId] ?? 0;
  if (currentShards < need) {
    return game;
  }

  return {
    ...game,
    beastShards: {
      ...game.beastShards,
      [beastId]: currentShards - need
    },
    ownedBeasts: [...game.ownedBeasts, { id: beastId, level: 1, exp: 0, star: 1 }],
    activeBeastId: game.activeBeastId ?? beastId,
    lastUpdatedAt: Date.now()
  };
}

export function setActiveBeast(game: GameState, beastId: BeastId): GameState {
  if (!getOwnedBeast(game, beastId)) {
    return game;
  }

  return {
    ...game,
    activeBeastId: beastId,
    lastUpdatedAt: Date.now()
  };
}

export function feedBeast(game: GameState, beastId: BeastId): GameState {
  const beast = getOwnedBeast(game, beastId);
  if (!beast) {
    return game;
  }

  const cost = 2 + (beast.star - 1);
  if (game.player.resources.beastFood < cost) {
    return game;
  }

  const next = withUpdatedBeast(game, beastId, (current) => applyBeastExp(current, 24 + current.star * 6));
  return {
    ...next,
    player: {
      ...next.player,
      resources: spendResources(next.player.resources, { beastFood: cost })
    },
    lastUpdatedAt: Date.now()
  };
}

export function rankUpBeast(game: GameState, beastId: BeastId): GameState {
  const beast = getOwnedBeast(game, beastId);
  if (!beast || beast.star >= 5) {
    return game;
  }

  const shardCost = 4 + beast.star;
  const crystalCost = 1 + beast.star;
  if ((game.beastShards[beastId] ?? 0) < shardCost || game.player.resources.soulCrystal < crystalCost) {
    return game;
  }

  const next = withUpdatedBeast(game, beastId, (current) => ({ ...current, star: current.star + 1 }));
  return {
    ...next,
    beastShards: {
      ...next.beastShards,
      [beastId]: (next.beastShards[beastId] ?? 0) - shardCost
    },
    player: {
      ...next.player,
      resources: spendResources(next.player.resources, { soulCrystal: crystalCost })
    },
    lastUpdatedAt: Date.now()
  };
}

function artifactCraftCost(template: ArtifactTemplate): Partial<Resources> {
  if (template.tier === 'common') {
    return { mysticIron: 2 };
  }
  if (template.tier === 'spirit') {
    return { mysticIron: 4, soulCrystal: 1 };
  }
  return { mysticIron: 6, soulCrystal: 2 };
}

function artifactRefineCost(template: ArtifactTemplate, level: number): Partial<Resources> {
  const multiplier = tierOrder[template.tier] + level;
  return {
    mysticIron: multiplier,
    soulCrystal: template.tier === 'common' ? 0 : Math.max(1, multiplier - 1)
  };
}

export function craftArtifact(game: GameState, artifactId: ArtifactId): GameState {
  const artifact = getOwnedArtifact(game, artifactId);
  const template = getArtifactTemplate(artifactId);
  if (!artifact || artifact.owned) {
    return game;
  }

  const shardNeed = ARTIFACT_SHARD_REQUIREMENT[artifactId];
  const shardCount = game.artifactShards[artifactId] ?? 0;
  const cost = artifactCraftCost(template);
  if (shardCount < shardNeed) {
    return game;
  }

  if (game.player.resources.mysticIron < (cost.mysticIron ?? 0) || game.player.resources.soulCrystal < (cost.soulCrystal ?? 0)) {
    return game;
  }

  return {
    ...game,
    artifactShards: {
      ...game.artifactShards,
      [artifactId]: shardCount - shardNeed
    },
    artifacts: game.artifacts.map((item) => (item.id === artifactId ? { ...item, owned: true, level: 1 } : item)),
    player: {
      ...game.player,
      resources: spendResources(game.player.resources, cost)
    },
    lastUpdatedAt: Date.now()
  };
}

export function refineArtifact(game: GameState, artifactId: ArtifactId): GameState {
  const artifact = getOwnedArtifact(game, artifactId);
  if (!artifact || !artifact.owned || artifact.level >= 5) {
    return game;
  }

  const template = getArtifactTemplate(artifactId);
  const cost = artifactRefineCost(template, artifact.level);
  if (game.player.resources.mysticIron < (cost.mysticIron ?? 0) || game.player.resources.soulCrystal < (cost.soulCrystal ?? 0)) {
    return game;
  }

  return {
    ...game,
    artifacts: game.artifacts.map((item) => (item.id === artifactId ? { ...item, level: item.level + 1 } : item)),
    player: {
      ...game.player,
      resources: spendResources(game.player.resources, cost)
    },
    lastUpdatedAt: Date.now()
  };
}

export function equipArtifact(game: GameState, artifactId: ArtifactId): GameState {
  const artifact = getOwnedArtifact(game, artifactId);
  if (!artifact?.owned) {
    return game;
  }

  const template = getArtifactTemplate(artifactId);
  return {
    ...game,
    equippedArtifacts: {
      ...game.equippedArtifacts,
      [template.slot]: artifactId
    },
    lastUpdatedAt: Date.now()
  };
}

function getEquippedArtifactInstances(game: GameState): ArtifactInstance[] {
  return Object.values(game.equippedArtifacts)
    .map((artifactId) => game.artifacts.find((artifact) => artifact.id === artifactId && artifact.owned))
    .filter((artifact): artifact is ArtifactInstance => Boolean(artifact));
}

function getArtifactEffects(artifact: ArtifactInstance): {
  stats: Partial<Stats>;
  critRate: number;
  skillBonus: number;
  beastAssistChance: number;
  openingShield: number;
} {
  switch (artifact.id) {
    case 'qingfeng-sword':
      return { stats: { atk: 5 + artifact.level * 3 }, critRate: 0, skillBonus: 0, beastAssistChance: 0, openingShield: 0 };
    case 'chixiao-gourd':
      return {
        stats: {},
        critRate: 0.02 + artifact.level * 0.012,
        skillBonus: 0.1 + artifact.level * 0.04,
        beastAssistChance: 0,
        openingShield: 0
      };
    case 'taixu-seal':
      return {
        stats: { atk: 8 + artifact.level * 4 },
        critRate: 0,
        skillBonus: 0,
        beastAssistChance: 0.08 + artifact.level * 0.02,
        openingShield: 0
      };
    case 'xuanwu-armor':
      return {
        stats: { def: 4 + artifact.level * 3 },
        critRate: 0,
        skillBonus: 0,
        beastAssistChance: 0,
        openingShield: 16 + artifact.level * 8
      };
    case 'zhaogu-mirror':
      return {
        stats: { spd: 3 + artifact.level * 2 },
        critRate: 0.03 + artifact.level * 0.012,
        skillBonus: 0,
        beastAssistChance: 0,
        openingShield: 0
      };
    case 'jiuzhuan-lotus':
      return {
        stats: { def: 8 + artifact.level * 4 },
        critRate: 0,
        skillBonus: 0,
        beastAssistChance: 0,
        openingShield: 22 + artifact.level * 10
      };
  }
}

function getBeastPassiveBonus(beast: BeastInstance | null): {
  stats: Partial<Stats>;
  beastAssistChance: number;
} {
  if (!beast) {
    return { stats: {}, beastAssistChance: 0 };
  }

  const template = getBeastTemplate(beast.id);
  const stats = {
    maxHp: scaleFromBase(template.baseStats.maxHp, beast.level, beast.star),
    atk: scaleFromBase(template.baseStats.atk, beast.level, beast.star),
    def: scaleFromBase(template.baseStats.def, beast.level, beast.star),
    spd: scaleFromBase(template.baseStats.spd, beast.level, beast.star),
    critRate: Number(((template.baseStats.critRate ?? 0) + beast.level * 0.002 + (beast.star - 1) * 0.005).toFixed(3))
  };

  return {
    stats,
    beastAssistChance: 0.12 + beast.star * 0.03 + beast.level * 0.006
  };
}

export function getPlayerFinalStats(game: GameState): DerivedStats {
  const activeBeast = game.activeBeastId ? getOwnedBeast(game, game.activeBeastId) ?? null : null;
  const beastBonus = getBeastPassiveBonus(activeBeast);
  const artifacts = getEquippedArtifactInstances(game);

  const base = {
    maxHp: game.player.maxHp + (beastBonus.stats.maxHp ?? 0),
    atk: game.player.atk + (beastBonus.stats.atk ?? 0),
    def: game.player.def + (beastBonus.stats.def ?? 0),
    spd: game.player.spd + (beastBonus.stats.spd ?? 0),
    critRate: clamp(game.player.critRate + (beastBonus.stats.critRate ?? 0), 0, 0.85),
    skillBonus: 0,
    beastAssistChance: beastBonus.beastAssistChance,
    openingShield: 0
  };

  for (const artifact of artifacts) {
    const effects = getArtifactEffects(artifact);
    base.maxHp += effects.stats.maxHp ?? 0;
    base.atk += effects.stats.atk ?? 0;
    base.def += effects.stats.def ?? 0;
    base.spd += effects.stats.spd ?? 0;
    base.critRate = clamp(base.critRate + effects.critRate, 0, 0.9);
    base.skillBonus += effects.skillBonus;
    base.beastAssistChance += effects.beastAssistChance;
    base.openingShield += effects.openingShield;
  }

  const battlePower = Math.round(base.maxHp * 0.35 + base.atk * 4.5 + base.def * 3.5 + base.spd * 2 + base.critRate * 180);

  return {
    maxHp: base.maxHp,
    atk: base.atk,
    def: base.def,
    spd: base.spd,
    critRate: base.critRate,
    currentHp: base.maxHp,
    battlePower,
    beastAssistChance: clamp(base.beastAssistChance, 0.12, 0.65),
    skillBonus: base.skillBonus,
    openingShield: base.openingShield
  };
}

export function createBattleContext(game: GameState): BattleContext {
  return {
    sectId: game.player.sectId,
    player: getPlayerFinalStats(game),
    activeBeast: game.activeBeastId ? getOwnedBeast(game, game.activeBeastId) ?? null : null,
    equippedArtifacts: getEquippedArtifactInstances(game),
    availablePills: game.player.resources.cultivationPill,
    progress: game.progress
  };
}

export function getAccessibleZones(progress: ProgressState) {
  return ZONES.filter((_, index) => index <= progress.unlockedZoneIndex);
}

export function getZoneEnemies(zoneId: ZoneId): EnemyConfig[] {
  return ENEMIES.filter((enemy) => enemy.zoneId === zoneId);
}

export function simulateTurnOrder(playerSpd: number, enemySpd: number): Array<'player' | 'enemy'> {
  return playerSpd >= enemySpd ? ['player', 'enemy'] : ['enemy', 'player'];
}

function createLog(actor: BattleActionLog['actor'], text: string): BattleActionLog {
  return { actor, text };
}

function rollBetween([min, max]: [number, number], rng: () => number) {
  return min + Math.floor(rng() * (max - min + 1));
}

function applyShield(shield: number, damage: number) {
  const absorbed = Math.min(shield, damage);
  return {
    remainingShield: shield - absorbed,
    damageTaken: damage - absorbed,
    absorbed
  };
}

function calculateDamage(raw: number, defense: number, critRate: number, guard: boolean, shield: number, rng: () => number) {
  const crit = rng() < critRate;
  const critRaw = crit ? raw * 1.6 : raw;
  const reduced = Math.max(1, Math.round(critRaw - defense * 0.55));
  const guarded = guard ? Math.max(1, Math.round(reduced * 0.65)) : reduced;
  const shieldResult = applyShield(shield, guarded);
  return {
    damage: shieldResult.damageTaken,
    shield: shieldResult.remainingShield,
    absorbed: shieldResult.absorbed,
    crit
  };
}

function createRewardBundle(enemy: EnemyConfig, progress: ProgressState, rng: () => number): RewardBundle {
  const resources: Resources = {
    spiritStone: rollBetween(enemy.reward.spiritStone, rng),
    cultivationPill: rollBetween(enemy.reward.cultivationPill, rng),
    beastFood: rollBetween(enemy.reward.beastFood, rng),
    mysticIron: rollBetween(enemy.reward.mysticIron, rng),
    soulCrystal: rollBetween(enemy.reward.soulCrystal, rng)
  };

  const currentZoneIndex = ZONES.findIndex((zone) => zone.id === enemy.zoneId);
  const unlockedZoneId =
    enemy.tier === 'boss' && currentZoneIndex === progress.unlockedZoneIndex && currentZoneIndex < ZONES.length - 1
      ? ZONES[currentZoneIndex + 1].id
      : undefined;

  return {
    resources,
    beastShards: {
      [enemy.reward.beastShard.id]: rollBetween(enemy.reward.beastShard.amount, rng)
    },
    artifactShards: {
      [enemy.reward.artifactShard.id]: rollBetween(enemy.reward.artifactShard.amount, rng)
    },
    beastExp: rollBetween(enemy.reward.beastExp, rng),
    unlockedZoneId
  };
}

export function startBattle(game: GameState, enemyId: string): BattleState {
  const context = createBattleContext(game);
  const enemy = getEnemyById(enemyId);

  return {
    enemy,
    playerHp: context.player.maxHp,
    enemyHp: enemy.stats.maxHp,
    playerStatus: {
      burnTurns: 0,
      frozenTurns: 0,
      guard: false,
      shield: context.player.openingShield
    },
    enemyStatus: {
      burnTurns: 0,
      frozenTurns: 0,
      guard: false,
      shield: 0
    },
    turn: 1,
    logs: [createLog('system', `历练开始：你遭遇了${enemy.name}。`)],
    finished: false,
    winner: null,
    enemySkillUsed: false,
    pillsUsed: 0
  };
}

function maybeFinishBattle(state: BattleState, context: BattleContext, rng: () => number): BattleState {
  if (state.finished) {
    return state;
  }

  if (state.enemyHp <= 0) {
    const reward = createRewardBundle(state.enemy, context.progress, rng);
    return {
      ...state,
      enemyHp: 0,
      finished: true,
      winner: 'player',
      reward,
      logs: [...state.logs, createLog('system', `你战胜了${state.enemy.name}，获得丰厚战利。`)]
    };
  }

  if (state.playerHp <= 0) {
    return {
      ...state,
      playerHp: 0,
      finished: true,
      winner: 'enemy',
      logs: [...state.logs, createLog('system', `${state.enemy.name}占了上风，你只得暂且退去。`)]
    };
  }

  return state;
}

function performPlayerAction(state: BattleState, context: BattleContext, action: BattleActionType, rng: () => number): BattleState {
  const next: BattleState = {
    ...state,
    logs: [...state.logs],
    playerStatus: { ...state.playerStatus },
    enemyStatus: { ...state.enemyStatus }
  };

  if (next.playerStatus.frozenTurns > 0) {
    next.playerStatus.frozenTurns -= 1;
    next.logs.push(createLog('system', '寒意缠身，你这一回合无法行动。'));
    return next;
  }

  if (action === 'guard') {
    next.playerStatus.guard = true;
    next.logs.push(createLog('player', '你凝神守元，准备迎击来势。'));
    return next;
  }

  if (action === 'pill') {
    const remainingPills = context.availablePills - next.pillsUsed;
    if (remainingPills <= 0) {
      next.logs.push(createLog('system', '修为丹已经用尽，只能硬撑一战。'));
      return next;
    }

    next.pillsUsed += 1;
    const heal = Math.round(context.player.maxHp * 0.32) + 18;
    next.playerHp = clamp(next.playerHp + heal, 0, context.player.maxHp);
    next.logs.push(createLog('player', `你吞服修为丹，恢复了${heal}点气血。`));
    return next;
  }

  let raw = context.player.atk;
  let text = '你挥出一记沉稳的普通攻击。';
  if (action === 'skill') {
    if (context.sectId === 'qingyun') {
      raw = context.player.atk * (1.22 + context.player.skillBonus);
      const heal = 10 + Math.round(context.player.maxHp * 0.08);
      next.playerHp = clamp(next.playerHp + heal, 0, context.player.maxHp);
      text = `你施展清心剑诀，剑意回环并回复${heal}点气血。`;
    } else if (context.sectId === 'chiyan') {
      raw = context.player.atk * (1.46 + context.player.skillBonus);
      text = '你催动焚脉真火，火势席卷而出。';
    } else {
      raw = context.player.atk * (0.92 + context.player.skillBonus);
      next.playerStatus.guard = true;
      next.playerStatus.shield += 10 + Math.round(context.player.maxHp * 0.06);
      text = '你施展寒魄护体，冰息绕身并伺机冻结对手。';
    }
  }

  const damageResult = calculateDamage(raw, next.enemy.stats.def, context.player.critRate, next.enemyStatus.guard, next.enemyStatus.shield, rng);
  next.enemyStatus.shield = damageResult.shield;
  next.enemyHp -= damageResult.damage;
  next.logs.push(
    createLog(
      'player',
      `${text}${damageResult.crit ? ' 暴击命中。' : ''}${damageResult.absorbed > 0 ? ` 护盾抵消${damageResult.absorbed}点。` : ''}造成${damageResult.damage}点伤害。`
    )
  );

  if (action === 'skill' && context.sectId === 'chiyan' && rng() < 0.55) {
    next.enemyStatus.burnTurns = Math.max(next.enemyStatus.burnTurns, 2);
    next.logs.push(createLog('system', `${next.enemy.name}被烈火灼烧。`));
  }

  if (action === 'skill' && context.sectId === 'xuanshuang' && rng() < 0.45) {
    next.enemyStatus.frozenTurns = Math.max(next.enemyStatus.frozenTurns, 1);
    next.logs.push(createLog('system', `${next.enemy.name}被寒气冻结，下一回合将失去行动。`));
  }

  return next;
}

function chooseEnemyAction(state: BattleState, rng: () => number): 'attack' | 'guard' | 'skill' {
  const lowHp = state.enemyHp / state.enemy.stats.maxHp < 0.35;
  if (state.enemy.tier === 'boss' && !state.enemySkillUsed && (state.turn >= 3 || rng() < 0.42)) {
    return 'skill';
  }
  if (lowHp && rng() < 0.55) {
    return 'guard';
  }
  return 'attack';
}

function performEnemyAction(state: BattleState, context: BattleContext, rng: () => number): BattleState {
  const next: BattleState = {
    ...state,
    logs: [...state.logs],
    playerStatus: { ...state.playerStatus },
    enemyStatus: { ...state.enemyStatus }
  };

  if (next.enemyStatus.frozenTurns > 0) {
    next.enemyStatus.frozenTurns -= 1;
    next.logs.push(createLog('system', `${next.enemy.name}被寒霜困住，错失了这一回合。`));
    return next;
  }

  const action = chooseEnemyAction(next, rng);
  if (action === 'guard') {
    next.enemyStatus.guard = true;
    next.logs.push(createLog('enemy', `${next.enemy.name}收敛妖气，暂作防守。`));
    return next;
  }

  const usingSkill = action === 'skill';
  const raw = usingSkill ? next.enemy.stats.atk * 1.42 : next.enemy.stats.atk;
  const damageResult = calculateDamage(raw, context.player.def, next.enemy.stats.critRate, next.playerStatus.guard, next.playerStatus.shield, rng);
  next.playerStatus.shield = damageResult.shield;
  next.playerHp -= damageResult.damage;
  next.logs.push(
    createLog(
      'enemy',
      `${next.enemy.name}${usingSkill ? `施展${next.enemy.skill?.name ?? '压制秘术'}` : '发动攻势'}。${damageResult.crit ? ' 命中要害。' : ''}${damageResult.absorbed > 0 ? ` 你的护盾抵消${damageResult.absorbed}点。` : ''}你受到${damageResult.damage}点伤害。`
    )
  );

  if (usingSkill) {
    next.enemySkillUsed = true;
  }

  return next;
}

function maybeTriggerBeastAssist(state: BattleState, context: BattleContext, rng: () => number): BattleState {
  if (!context.activeBeast || state.finished || rng() > context.player.beastAssistChance) {
    return state;
  }

  const next: BattleState = {
    ...state,
    logs: [...state.logs],
    playerStatus: { ...state.playerStatus },
    enemyStatus: { ...state.enemyStatus }
  };
  const beast = context.activeBeast;
  const template = getBeastTemplate(beast.id);

  if (beast.id === 'qingluan') {
    const heal = 12 + beast.level * 4 + beast.star * 7;
    next.playerHp = clamp(next.playerHp + heal, 0, context.player.maxHp);
    next.logs.push(createLog('beast', `${template.name}施展${template.assistSkill.name}，为你回复${heal}点气血。`));
    return next;
  }

  if (beast.id === 'xuangui') {
    const shield = 14 + beast.level * 5 + beast.star * 8;
    next.playerStatus.shield += shield;
    next.logs.push(createLog('beast', `${template.name}施展${template.assistSkill.name}，为你增加${shield}点护盾。`));
    return next;
  }

  const raw = beast.id === 'yanhu' ? 16 + beast.level * 7 + beast.star * 10 : 12 + beast.level * 5 + beast.star * 8;
  const damageResult = calculateDamage(raw, next.enemy.stats.def, 0.12 + beast.star * 0.02, next.enemyStatus.guard, next.enemyStatus.shield, rng);
  next.enemyStatus.shield = damageResult.shield;
  next.enemyHp -= damageResult.damage;

  if (beast.id === 'baize') {
    const recover = 8 + beast.level * 2;
    next.playerHp = clamp(next.playerHp + recover, 0, context.player.maxHp);
    next.logs.push(
      createLog(
        'beast',
        `${template.name}施展${template.assistSkill.name}，造成${damageResult.damage}点伤害，并为你回转${recover}点气血。`
      )
    );
    return next;
  }

  next.logs.push(createLog('beast', `${template.name}施展${template.assistSkill.name}，对敌人造成${damageResult.damage}点伤害。`));
  return next;
}

function applyEndOfRoundEffects(state: BattleState): BattleState {
  const next: BattleState = {
    ...state,
    logs: [...state.logs],
    playerStatus: { ...state.playerStatus },
    enemyStatus: { ...state.enemyStatus }
  };

  if (next.enemyStatus.burnTurns > 0 && next.enemyHp > 0) {
    const burnDamage = 10 + Math.round(next.enemy.stats.maxHp * 0.05);
    const shieldResult = applyShield(next.enemyStatus.shield, burnDamage);
    next.enemyStatus.shield = shieldResult.remainingShield;
    next.enemyHp -= shieldResult.damageTaken;
    next.enemyStatus.burnTurns -= 1;
    next.logs.push(createLog('system', `${next.enemy.name}遭受灼烧，额外损失${shieldResult.damageTaken}点气血。`));
  }

  next.playerStatus.guard = false;
  next.enemyStatus.guard = false;
  next.turn += 1;
  return next;
}

export function applyBattleAction(
  state: BattleState,
  context: BattleContext,
  action: BattleActionType,
  rng: () => number = Math.random
): BattleState {
  if (state.finished) {
    return state;
  }

  let next: BattleState = {
    ...state,
    logs: [...state.logs],
    playerStatus: { ...state.playerStatus },
    enemyStatus: { ...state.enemyStatus }
  };

  const order = simulateTurnOrder(context.player.spd, state.enemy.stats.spd);
  for (const actor of order) {
    if (next.finished) {
      break;
    }

    next = actor === 'player' ? performPlayerAction(next, context, action, rng) : performEnemyAction(next, context, rng);
    next = maybeFinishBattle(next, context, rng);
  }

  if (!next.finished) {
    next = maybeTriggerBeastAssist(next, context, rng);
    next = maybeFinishBattle(next, context, rng);
  }

  if (!next.finished) {
    next = applyEndOfRoundEffects(next);
    next = maybeFinishBattle(next, context, rng);
  }

  return next;
}

function mergeShardRecord<T extends string>(base: Partial<Record<T, number>>, delta: Partial<Record<T, number>>) {
  const next = { ...base };
  for (const [key, value] of Object.entries(delta) as Array<[T, number]>) {
    next[key] = (next[key] ?? 0) + value;
  }
  return next;
}

export function grantRewards(game: GameState, reward: RewardBundle, defeatedEnemy?: EnemyConfig): GameState {
  let ownedBeasts = [...game.ownedBeasts];
  if (game.activeBeastId && reward.beastExp > 0) {
    ownedBeasts = ownedBeasts.map((beast) => (beast.id === game.activeBeastId ? applyBeastExp(beast, reward.beastExp) : beast));
  }

  const defeatedBosses =
    defeatedEnemy?.tier === 'boss' && !game.progress.defeatedBosses.includes(defeatedEnemy.zoneId)
      ? [...game.progress.defeatedBosses, defeatedEnemy.zoneId]
      : game.progress.defeatedBosses;

  const unlockedIndex = reward.unlockedZoneId
    ? Math.max(game.progress.unlockedZoneIndex, ZONES.findIndex((zone) => zone.id === reward.unlockedZoneId))
    : game.progress.unlockedZoneIndex;

  return {
    ...game,
    ownedBeasts,
    beastShards: mergeShardRecord(game.beastShards, reward.beastShards),
    artifactShards: mergeShardRecord(game.artifactShards, reward.artifactShards),
    progress: {
      unlockedZoneIndex: unlockedIndex,
      defeatedBosses
    },
    player: {
      ...game.player,
      hp: game.player.maxHp,
      resources: addResources(game.player.resources, reward.resources)
    },
    lastUpdatedAt: Date.now()
  };
}

export function grantDefeatCompensation(game: GameState, zoneId: ZoneId, pillsUsed: number): GameState {
  const zoneIndex = ZONES.findIndex((zone) => zone.id === zoneId);
  const resources = addResources(emptyResources(), {
    spiritStone: 12 + zoneIndex * 8,
    cultivationPill: zoneIndex > 0 ? 1 : 0,
    beastFood: 1,
    mysticIron: 0,
    soulCrystal: 0
  });

  return {
    ...game,
    player: {
      ...game.player,
      hp: game.player.maxHp,
      resources: addResources(spendResources(game.player.resources, { cultivationPill: pillsUsed }), resources)
    },
    lastUpdatedAt: Date.now()
  };
}

export function resolveBattleOutcome(game: GameState, battle: BattleState): GameState {
  const afterPillSpend = {
    ...game,
    player: {
      ...game.player,
      resources: spendResources(game.player.resources, { cultivationPill: battle.pillsUsed })
    }
  };

  if (battle.winner === 'player' && battle.reward) {
    return grantRewards(afterPillSpend, battle.reward, battle.enemy);
  }

  if (battle.winner === 'enemy') {
    return grantDefeatCompensation(game, battle.enemy.zoneId, battle.pillsUsed);
  }

  return afterPillSpend;
}

export function getRealmProgressLabel(player: GameState['player']): string {
  const realm = getRealmConfig(player.realm);
  if (player.level >= realm.maxLevel) {
    return `${realm.name}${player.level}层 · 突破进度 ${player.cultivationExp}/${realm.breakthroughExp}`;
  }
  return `${realm.name}${player.level}层 · 修为 ${player.cultivationExp}/${getExpToNextLevel(player.level, player.realm)}`;
}

export function getBattleSummaryReward(reward?: RewardBundle): string[] {
  if (!reward) {
    return [];
  }

  const lines: string[] = [];
  if (reward.resources.spiritStone) {
    lines.push(`灵石 +${reward.resources.spiritStone}`);
  }
  if (reward.resources.cultivationPill) {
    lines.push(`修为丹 +${reward.resources.cultivationPill}`);
  }
  if (reward.resources.beastFood) {
    lines.push(`兽粮 +${reward.resources.beastFood}`);
  }
  if (reward.resources.mysticIron) {
    lines.push(`玄铁 +${reward.resources.mysticIron}`);
  }
  if (reward.resources.soulCrystal) {
    lines.push(`灵晶 +${reward.resources.soulCrystal}`);
  }

  const [beastId, beastAmount] = Object.entries(reward.beastShards)[0] ?? [];
  if (beastId && beastAmount) {
    lines.push(`${getBeastTemplate(beastId as BeastId).name}碎片 +${beastAmount}`);
  }

  const [artifactId, artifactAmount] = Object.entries(reward.artifactShards)[0] ?? [];
  if (artifactId && artifactAmount) {
    lines.push(`${getArtifactTemplate(artifactId as ArtifactId).name}碎片 +${artifactAmount}`);
  }

  if (reward.beastExp) {
    lines.push(`神兽经验 +${reward.beastExp}`);
  }
  if (reward.unlockedZoneId) {
    lines.push(`解锁新区：${getZoneById(reward.unlockedZoneId).name}`);
  }
  return lines;
}

export function getEquippedArtifactLabel(game: GameState, slot: ArtifactSlot): string {
  const artifactId = game.equippedArtifacts[slot];
  if (!artifactId) {
    return '未装备';
  }
  return getArtifactTemplate(artifactId).name;
}
