import {
  breakthrough,
  craftArtifact,
  createNewGame,
  cultivate,
  equipArtifact,
  feedBeast,
  rankUpBeast,
  refineArtifact,
  resolveBattleOutcome,
  setActiveBeast,
  summonBeast
} from './engine';
import { loadGame, resetGame as clearStoredGame, saveGame } from './storage';
import type { ArtifactId, BattleState, BeastId, GameState, SectId } from './types';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  type PropsWithChildren
} from 'react';

type GameAction =
  | { type: 'create'; name: string; sectId: SectId }
  | { type: 'cultivate' }
  | { type: 'breakthrough' }
  | { type: 'summon-beast'; beastId: BeastId }
  | { type: 'set-active-beast'; beastId: BeastId }
  | { type: 'feed-beast'; beastId: BeastId }
  | { type: 'rank-up-beast'; beastId: BeastId }
  | { type: 'craft-artifact'; artifactId: ArtifactId }
  | { type: 'refine-artifact'; artifactId: ArtifactId }
  | { type: 'equip-artifact'; artifactId: ArtifactId }
  | { type: 'resolve-battle'; battle: BattleState }
  | { type: 'reset' };

interface GameContextValue {
  game: GameState | null;
  dispatch: Dispatch<GameAction>;
}

const GameContext = createContext<GameContextValue | null>(null);

function reducer(state: GameState | null, action: GameAction): GameState | null {
  switch (action.type) {
    case 'create':
      return createNewGame(action.name, action.sectId);
    case 'cultivate':
      return state ? cultivate(state) : state;
    case 'breakthrough':
      return state ? breakthrough(state) : state;
    case 'summon-beast':
      return state ? summonBeast(state, action.beastId) : state;
    case 'set-active-beast':
      return state ? setActiveBeast(state, action.beastId) : state;
    case 'feed-beast':
      return state ? feedBeast(state, action.beastId) : state;
    case 'rank-up-beast':
      return state ? rankUpBeast(state, action.beastId) : state;
    case 'craft-artifact':
      return state ? craftArtifact(state, action.artifactId) : state;
    case 'refine-artifact':
      return state ? refineArtifact(state, action.artifactId) : state;
    case 'equip-artifact':
      return state ? equipArtifact(state, action.artifactId) : state;
    case 'resolve-battle':
      return state ? resolveBattleOutcome(state, action.battle) : state;
    case 'reset':
      clearStoredGame();
      return null;
    default:
      return state;
  }
}

export function GameProvider({ children }: PropsWithChildren) {
  const [game, dispatch] = useReducer(reducer, null, () => loadGame());

  useEffect(() => {
    if (game) {
      saveGame(game);
    }
  }, [game]);

  const value = useMemo(() => ({ game, dispatch }), [game]);
  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within GameProvider');
  }

  return context;
}
