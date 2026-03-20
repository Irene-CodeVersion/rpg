import type {
  ArtifactId,
  ArtifactTemplate,
  BeastId,
  BeastTemplate,
  EnemyConfig,
  RealmConfig,
  SectConfig,
  ZoneConfig
} from './types';

export const STORAGE_KEY = 'xiu-xian-rpg-save';

export const RESOURCE_LABELS = {
  spiritStone: '灵石',
  cultivationPill: '修为丹',
  beastFood: '兽粮',
  mysticIron: '玄铁',
  soulCrystal: '灵晶'
} as const;

export const REALMS: RealmConfig[] = [
  {
    id: 'qi',
    name: '练气',
    maxLevel: 6,
    breakthroughExp: 180,
    breakthroughBonus: { maxHp: 22, atk: 8, def: 6, spd: 3, critRate: 0.01 }
  },
  {
    id: 'foundation',
    name: '筑基',
    maxLevel: 10,
    breakthroughExp: 240,
    breakthroughBonus: { maxHp: 34, atk: 11, def: 8, spd: 4, critRate: 0.015 }
  },
  {
    id: 'golden',
    name: '金丹',
    maxLevel: 14,
    breakthroughExp: 320,
    breakthroughBonus: { maxHp: 48, atk: 16, def: 11, spd: 5, critRate: 0.02 }
  },
  {
    id: 'nascent',
    name: '元婴',
    maxLevel: 18,
    breakthroughExp: 9999,
    breakthroughBonus: { maxHp: 0, atk: 0, def: 0, spd: 0, critRate: 0 }
  }
];

export const SECTS: SectConfig[] = [
  {
    id: 'qingyun',
    name: '青云宗',
    theme: '剑气清明，攻守调和。',
    baseStats: { maxHp: 118, atk: 24, def: 16, spd: 12, critRate: 0.1 },
    skill: {
      name: '清心剑诀',
      description: '对单体造成稳定伤害，并回复自身少量气血。'
    }
  },
  {
    id: 'chiyan',
    name: '赤炎谷',
    theme: '真火灼脉，以攻代守。',
    baseStats: { maxHp: 104, atk: 30, def: 12, spd: 14, critRate: 0.12 },
    skill: {
      name: '焚脉真火',
      description: '造成高额爆发伤害，并有概率附加灼烧。'
    }
  },
  {
    id: 'xuanshuang',
    name: '玄霜门',
    theme: '冰魄护体，稳守后发。',
    baseStats: { maxHp: 126, atk: 20, def: 19, spd: 10, critRate: 0.08 },
    skill: {
      name: '寒魄护体',
      description: '获得减伤护体，并有概率冻结敌人一回合。'
    }
  }
];

export const BEASTS: BeastTemplate[] = [
  {
    id: 'qingluan',
    name: '青鸾',
    rarity: 'rare',
    baseStats: { maxHp: 14 },
    passiveText: '提升少量气血，协战时治疗主人。',
    assistSkill: { name: '流羽回春', description: '协战后回复主人生命。' }
  },
  {
    id: 'yanhu',
    name: '炎虎',
    rarity: 'epic',
    baseStats: { atk: 7 },
    passiveText: '提升攻击，协战时造成额外火焰伤害。',
    assistSkill: { name: '裂炎扑杀', description: '协战造成高额伤害。' }
  },
  {
    id: 'xuangui',
    name: '玄龟',
    rarity: 'rare',
    baseStats: { def: 7 },
    passiveText: '提升防御，协战时为主人加护盾。',
    assistSkill: { name: '玄壳灵幕', description: '协战时为主人附加护盾。' }
  },
  {
    id: 'baize',
    name: '白泽',
    rarity: 'epic',
    baseStats: { atk: 3, def: 3, spd: 3, critRate: 0.03 },
    passiveText: '全面提升属性，协战时鼓舞主人。',
    assistSkill: { name: '瑞意天听', description: '协战造成伤害并提升主人攻势。' }
  }
];

export const ARTIFACTS: ArtifactTemplate[] = [
  {
    id: 'qingfeng-sword',
    name: '青锋古剑',
    slot: 'weapon',
    tier: 'common',
    passiveName: '剑意流转',
    passiveText: '提升攻击力。'
  },
  {
    id: 'chixiao-gourd',
    name: '赤霄葫芦',
    slot: 'weapon',
    tier: 'spirit',
    passiveName: '赤霄炽心',
    passiveText: '提升暴击与技能伤害。'
  },
  {
    id: 'taixu-seal',
    name: '太虚古印',
    slot: 'weapon',
    tier: 'immortal',
    passiveName: '天印镇魂',
    passiveText: '提升攻击并提高神兽协战概率。'
  },
  {
    id: 'xuanwu-armor',
    name: '玄武宝甲',
    slot: 'relic',
    tier: 'common',
    passiveName: '玄甲护身',
    passiveText: '战斗开始时获得护盾，并提升防御。'
  },
  {
    id: 'zhaogu-mirror',
    name: '照骨灵镜',
    slot: 'relic',
    tier: 'spirit',
    passiveName: '照心映魄',
    passiveText: '提升暴击与速度。'
  },
  {
    id: 'jiuzhuan-lotus',
    name: '九转莲台',
    slot: 'relic',
    tier: 'immortal',
    passiveName: '莲华归藏',
    passiveText: '大幅提升护盾与防御。'
  }
];

export const ENEMIES: EnemyConfig[] = [
  {
    id: 'mist-wolf',
    zoneId: 'yunze',
    name: '雾林狼妖',
    title: '云泽林巡猎者',
    tier: 'normal',
    stats: { maxHp: 88, atk: 21, def: 9, spd: 10, critRate: 0.06 },
    reward: {
      spiritStone: [18, 28],
      cultivationPill: [0, 1],
      beastFood: [1, 2],
      mysticIron: [1, 2],
      soulCrystal: [0, 1],
      beastShard: { id: 'qingluan', amount: [1, 2] },
      artifactShard: { id: 'qingfeng-sword', amount: [1, 2] },
      beastExp: [10, 16]
    }
  },
  {
    id: 'green-vine-spirit',
    zoneId: 'yunze',
    name: '青藤木灵',
    title: '云泽林草木精怪',
    tier: 'normal',
    stats: { maxHp: 94, atk: 18, def: 11, spd: 9, critRate: 0.05 },
    reward: {
      spiritStone: [16, 30],
      cultivationPill: [1, 1],
      beastFood: [1, 3],
      mysticIron: [1, 2],
      soulCrystal: [0, 1],
      beastShard: { id: 'xuangui', amount: [1, 2] },
      artifactShard: { id: 'xuanwu-armor', amount: [1, 2] },
      beastExp: [10, 18]
    }
  },
  {
    id: 'swamp-serpent-king',
    zoneId: 'yunze',
    name: '泽泽蛇王',
    title: '云泽林首领',
    tier: 'boss',
    stats: { maxHp: 142, atk: 26, def: 14, spd: 11, critRate: 0.09 },
    reward: {
      spiritStone: [42, 56],
      cultivationPill: [1, 2],
      beastFood: [2, 4],
      mysticIron: [2, 4],
      soulCrystal: [1, 2],
      beastShard: { id: 'qingluan', amount: [2, 4] },
      artifactShard: { id: 'qingfeng-sword', amount: [2, 3] },
      beastExp: [18, 28]
    },
    skill: { name: '毒沼绞杀', description: '造成一次沉重打击。' }
  },
  {
    id: 'lava-hound',
    zoneId: 'chiyan',
    name: '熔岩獒',
    title: '赤岩窟暴烈妖兽',
    tier: 'normal',
    stats: { maxHp: 136, atk: 31, def: 16, spd: 13, critRate: 0.1 },
    reward: {
      spiritStone: [34, 46],
      cultivationPill: [1, 2],
      beastFood: [2, 4],
      mysticIron: [2, 4],
      soulCrystal: [1, 2],
      beastShard: { id: 'yanhu', amount: [1, 2] },
      artifactShard: { id: 'chixiao-gourd', amount: [1, 2] },
      beastExp: [18, 24]
    }
  },
  {
    id: 'red-rock-puppet',
    zoneId: 'chiyan',
    name: '赤岩傀',
    title: '赤岩窟古傀儡',
    tier: 'normal',
    stats: { maxHp: 150, atk: 27, def: 20, spd: 11, critRate: 0.07 },
    reward: {
      spiritStone: [32, 48],
      cultivationPill: [1, 2],
      beastFood: [2, 3],
      mysticIron: [2, 5],
      soulCrystal: [1, 2],
      beastShard: { id: 'yanhu', amount: [1, 2] },
      artifactShard: { id: 'zhaogu-mirror', amount: [1, 2] },
      beastExp: [18, 26]
    }
  },
  {
    id: 'flame-bat-emperor',
    zoneId: 'chiyan',
    name: '炎蝠王',
    title: '赤岩窟首领',
    tier: 'boss',
    stats: { maxHp: 196, atk: 36, def: 18, spd: 15, critRate: 0.11 },
    reward: {
      spiritStone: [58, 72],
      cultivationPill: [2, 3],
      beastFood: [3, 5],
      mysticIron: [3, 5],
      soulCrystal: [2, 3],
      beastShard: { id: 'yanhu', amount: [2, 4] },
      artifactShard: { id: 'chixiao-gourd', amount: [2, 3] },
      beastExp: [28, 36]
    },
    skill: { name: '火翼焚风', description: '释放炽烈风刃。' }
  },
  {
    id: 'void-feather',
    zoneId: 'xuantian',
    name: '虚羽妖',
    title: '玄天台异界残影',
    tier: 'normal',
    stats: { maxHp: 205, atk: 41, def: 24, spd: 18, critRate: 0.13 },
    reward: {
      spiritStone: [56, 72],
      cultivationPill: [2, 3],
      beastFood: [3, 5],
      mysticIron: [4, 6],
      soulCrystal: [2, 4],
      beastShard: { id: 'baize', amount: [1, 2] },
      artifactShard: { id: 'taixu-seal', amount: [1, 2] },
      beastExp: [30, 40]
    }
  },
  {
    id: 'cold-lotus-shadow',
    zoneId: 'xuantian',
    name: '寒莲影',
    title: '玄天台灵息化形',
    tier: 'normal',
    stats: { maxHp: 188, atk: 38, def: 22, spd: 20, critRate: 0.15 },
    reward: {
      spiritStone: [54, 70],
      cultivationPill: [2, 3],
      beastFood: [3, 5],
      mysticIron: [4, 6],
      soulCrystal: [2, 4],
      beastShard: { id: 'baize', amount: [1, 2] },
      artifactShard: { id: 'jiuzhuan-lotus', amount: [1, 2] },
      beastExp: [30, 40]
    }
  },
  {
    id: 'sky-altar-lord',
    zoneId: 'xuantian',
    name: '天台镇守',
    title: '玄天台首领',
    tier: 'boss',
    stats: { maxHp: 262, atk: 48, def: 28, spd: 19, critRate: 0.16 },
    reward: {
      spiritStone: [86, 110],
      cultivationPill: [3, 4],
      beastFood: [4, 6],
      mysticIron: [5, 7],
      soulCrystal: [3, 5],
      beastShard: { id: 'baize', amount: [2, 4] },
      artifactShard: { id: 'taixu-seal', amount: [2, 3] },
      beastExp: [42, 56]
    },
    skill: { name: '天阙震鸣', description: '发动强势镇压一击。' }
  }
];

export const ZONES: ZoneConfig[] = [
  {
    id: 'yunze',
    name: '云泽林',
    description: '灵雾氤氲，适合初入道途的修士试锋。',
    normalEnemyIds: ['mist-wolf', 'green-vine-spirit'],
    bossEnemyId: 'swamp-serpent-king'
  },
  {
    id: 'chiyan',
    name: '赤岩窟',
    description: '烈火与矿脉并存，敌人攻势更猛。',
    normalEnemyIds: ['lava-hound', 'red-rock-puppet'],
    bossEnemyId: 'flame-bat-emperor'
  },
  {
    id: 'xuantian',
    name: '玄天台',
    description: '高阶试炼之地，唯有强者方可登临。',
    normalEnemyIds: ['void-feather', 'cold-lotus-shadow'],
    bossEnemyId: 'sky-altar-lord'
  }
];

export const ARTIFACT_SHARD_REQUIREMENT: Record<ArtifactId, number> = {
  'qingfeng-sword': 3,
  'chixiao-gourd': 3,
  'taixu-seal': 3,
  'xuanwu-armor': 3,
  'zhaogu-mirror': 3,
  'jiuzhuan-lotus': 3
};

export const BEAST_SHARD_REQUIREMENT: Record<BeastId, number> = {
  qingluan: 5,
  yanhu: 5,
  xuangui: 5,
  baize: 5
};
