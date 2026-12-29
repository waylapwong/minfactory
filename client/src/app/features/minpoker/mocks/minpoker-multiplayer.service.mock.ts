import { signal } from '@angular/core';
import { MinPokerGameVm } from '../models/viewmodels/minpoker-game.vm';

export const MINPOKER_MULTIPLAYER_GAME_SIGNAL = signal(new MinPokerGameVm());
export const MINPOKER_MULTIPLAYER_PLAYER_ID_SIGNAL = signal('');
export const MINPOKER_MULTIPLAYER_ERROR_MESSAGE_SIGNAL = signal('');
export const MINPOKER_MULTIPLAYER_STATUS_MESSAGE_SIGNAL = signal('');
export const MINPOKER_MULTIPLAYER_ACTION_PENDING_SIGNAL = signal(false);
export const MINPOKER_MULTIPLAYER_NEEDS_ACTION_SYNC_SIGNAL = signal(false);
export const MINPOKER_MULTIPLAYER_SERVICE_MOCK = {
  actionPending: MINPOKER_MULTIPLAYER_ACTION_PENDING_SIGNAL.asReadonly(),
  betAction: vi.fn().mockName('betAction'),
  connect: vi.fn().mockName('connect'),
  disconnect: vi.fn().mockName('disconnect'),
  errorMessage: MINPOKER_MULTIPLAYER_ERROR_MESSAGE_SIGNAL.asReadonly(),
  game: MINPOKER_MULTIPLAYER_GAME_SIGNAL.asReadonly(),
  leaveGame: vi.fn().mockName('leaveGame'),
  needsActionSync: MINPOKER_MULTIPLAYER_NEEDS_ACTION_SYNC_SIGNAL.asReadonly(),
  playerId: MINPOKER_MULTIPLAYER_PLAYER_ID_SIGNAL.asReadonly(),
  pauseGame: vi.fn().mockName('pauseGame'),
  resumeGame: vi.fn().mockName('resumeGame'),
  statusMessage: MINPOKER_MULTIPLAYER_STATUS_MESSAGE_SIGNAL.asReadonly(),
  seatGame: vi.fn().mockName('seatGame'),
  startGame: vi.fn().mockName('startGame'),
  syncGame: vi.fn().mockName('syncGame'),
  setGameId: vi.fn().mockName('setGameId'),
};
