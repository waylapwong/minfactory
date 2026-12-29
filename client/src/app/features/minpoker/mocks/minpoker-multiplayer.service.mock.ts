import { signal } from '@angular/core';
import { MinPokerGameVm } from '../models/viewmodels/minpoker-game.vm';

export const MINPOKER_MULTIPLAYER_GAME_SIGNAL = signal(new MinPokerGameVm());
export const MINPOKER_MULTIPLAYER_PLAYER_ID_SIGNAL = signal('');
export const MINPOKER_MULTIPLAYER_ERROR_MESSAGE_SIGNAL = signal('');
export const MINPOKER_MULTIPLAYER_STATUS_MESSAGE_SIGNAL = signal('');
export const MINPOKER_MULTIPLAYER_SERVICE_MOCK = {
  connect: vi.fn().mockName('connect'),
  disconnect: vi.fn().mockName('disconnect'),
  errorMessage: MINPOKER_MULTIPLAYER_ERROR_MESSAGE_SIGNAL.asReadonly(),
  game: MINPOKER_MULTIPLAYER_GAME_SIGNAL.asReadonly(),
  leaveGame: vi.fn().mockName('leaveGame'),
  playerId: MINPOKER_MULTIPLAYER_PLAYER_ID_SIGNAL.asReadonly(),
  pauseGame: vi.fn().mockName('pauseGame'),
  resumeGame: vi.fn().mockName('resumeGame'),
  statusMessage: MINPOKER_MULTIPLAYER_STATUS_MESSAGE_SIGNAL.asReadonly(),
  seatGame: vi.fn().mockName('seatGame'),
  startGame: vi.fn().mockName('startGame'),
  setGameId: vi.fn().mockName('setGameId'),
};
