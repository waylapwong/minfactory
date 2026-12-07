import { signal } from '@angular/core';
import { MinPokerPublicGamesVm } from '../models/viewmodels/minpoker-public-games.vm';

const myGamesVmSignal = signal<MinPokerPublicGamesVm>(new MinPokerPublicGamesVm());
const publicGamesVmSignal = signal<MinPokerPublicGamesVm>(new MinPokerPublicGamesVm());

export const MINPOKER_GAME_SERVICE_MOCK = {
  loadGames: vi.fn().mockName('loadGames').mockResolvedValue(undefined),
  myGamesVm: myGamesVmSignal.asReadonly(),
  publicGamesVm: publicGamesVmSignal.asReadonly(),
  createGame: vi.fn().mockName('createGame').mockResolvedValue(undefined),
  deleteGame: vi.fn().mockName('deleteGame').mockResolvedValue(undefined),
};
