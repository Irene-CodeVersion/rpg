import { STORAGE_KEY } from './constants';
import { normalizeGameState } from './engine';
import type { GameState } from './types';

export function loadGame(): GameState | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    return normalizeGameState(JSON.parse(raw) as GameState);
  } catch (error) {
    console.error('Failed to load save', error);
    return null;
  }
}

export function saveGame(game: GameState): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
}

export function resetGame(): void {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(STORAGE_KEY);
}
