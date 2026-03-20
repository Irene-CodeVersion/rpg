import { describe, expect, it } from 'vitest';
import {
  applyBattleAction,
  canBreakthrough,
  createBattleContext,
  createNewGame,
  cultivate,
  getArtifactTemplate,
  getPlayerFinalStats,
  resolveBattleOutcome,
  simulateTurnOrder,
  startBattle,
  summonBeast
} from './engine';
import type { GameState } from './types';

describe('game engine', () => {
  it('gives player priority on speed tie', () => {
    expect(simulateTurnOrder(12, 12)).toEqual(['player', 'enemy']);
  });

  it('allows breakthrough after enough cultivation', () => {
    let game = createNewGame('霁雪', 'qingyun');
    for (let index = 0; index < 24; index += 1) {
      game = cultivate(game, () => 0.95);
    }

    expect(canBreakthrough(game.player)).toBe(true);
  });

  it('can summon beast when shards are sufficient', () => {
    const game = createNewGame('扶摇', 'qingyun');
    const next = summonBeast(
      {
        ...game,
        beastShards: { qingluan: 5 }
      },
      'qingluan'
    );

    expect(next.ownedBeasts).toHaveLength(1);
    expect(next.activeBeastId).toBe('qingluan');
    expect(getPlayerFinalStats(next).maxHp).toBeGreaterThan(game.player.maxHp);
  });

  it('resolves a boss battle and unlocks the next zone', () => {
    const game: GameState = {
      ...createNewGame('清河', 'qingyun'),
      player: {
        ...createNewGame('清河', 'qingyun').player,
        atk: 240,
        maxHp: 320,
        hp: 320
      }
    };
    const context = createBattleContext(game);
    const state = startBattle(game, 'swamp-serpent-king');
    const result = applyBattleAction(state, context, 'skill', () => 0);
    const settled = resolveBattleOutcome(game, result);

    expect(result.winner).toBe('player');
    expect(settled.progress.unlockedZoneIndex).toBe(1);
  });

  it('keeps artifact metadata stable for crafted items', () => {
    expect(getArtifactTemplate('taixu-seal').slot).toBe('weapon');
  });
});
