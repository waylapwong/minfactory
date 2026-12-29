import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum';

export interface MinPokerMatchUpdatedPlayerEvent {
  id: string;
  name: string;
  seat: number;
  stack: number;
  connected: boolean;
}

export class MinPokerMatchUpdatedEvent {
  public bigBlind!: number;
  public bannedParticipants!: { id: string; name: string }[];
  public isOwner!: boolean;
  public matchId!: string;
  public name!: string;
  public ownParticipantId!: string | null;
  public observers!: {
    id: string;
    name: string;
    connected: boolean;
  }[];
  public players!: MinPokerMatchUpdatedPlayerEvent[];
  public smallBlind!: number;
  public status!: MinPokerGameStatus;
  public tableSize!: number;
}
