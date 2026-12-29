import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum.js';

export class MinPokerUpdatedEvent {
  public bigBlind!: number;
  public creatorId!: string;
  public matchId!: string;
  public name!: string;
  public observers!: Array<{
    id: string;
    name: string;
    connected: boolean;
  }>;
  public players!: Array<{
    id: string;
    name: string;
    seat: number;
    stack: number;
    connected: boolean;
  }>;
  public smallBlind!: number;
  public status!: MinPokerGameStatus;
  public tableSize!: number;
}
