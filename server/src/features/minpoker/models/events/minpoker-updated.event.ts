import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum.js';

export class MinPokerUpdatedEvent {
  public bigBlind!: number;
  public bannedParticipants!: Array<{ id: string; name: string }>;
  public isOwner!: boolean;
  public matchId!: string;
  public name!: string;
  public ownParticipantId!: string | null;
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
