import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum';

export class MinPokerGameSeatVm {
  public connected: boolean = false;
  public id: string = '';
  public name: string = '';
  public seat: number = -1;
  public stack: number = 0;
}

export class MinPokerGameVm {
  public bigBlind: number = 0;
  public bannedParticipants: { id: string; name: string }[] = [];
  public gameId: string = '';
  public gameName: string = '';
  public hand: string[] = [];
  public isObserver: boolean = true;
  public isOwner: boolean = false;
  public observers: { id: string; name: string; connected: boolean }[] = [];
  public seats: (MinPokerGameSeatVm | null)[] = [];
  public smallBlind: number = 0;
  public status: MinPokerGameStatus = MinPokerGameStatus.Waiting;
  public tableSize: number = 0;
}
