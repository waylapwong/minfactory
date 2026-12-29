import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum';

export class MinPokerPublicGameVm {
  public bigBlind!: number;
  public createdAt!: Date;
  public id!: string;
  public maxPlayerCount!: number;
  public name!: string;
  public observerCount!: number;
  public playerCount!: number;
  public smallBlind!: number;
  public status!: MinPokerGameStatus;
}
