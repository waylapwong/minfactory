import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum';

export interface MinPokerMatchUpdatedPlayerEvent {
  id: string;
  name: string;
  seat: number;
  stack: number;
  connected: boolean;
  bet?: number;
  allIn?: boolean;
}

export class MinPokerMatchUpdatedEvent {
  public bigBlind!: number;
  public bannedParticipants!: { id: string; name: string }[];
  public activeTimeMs?: number;
  public board?: string[];
  public blindLevel?: number;
  public blindLevelRemainingMs?: number;
  public bigBlindSeat?: number | null;
  public dealerDraw?: {
    participantId: string;
    seat: number;
    card: string;
    round: number;
    isDealer: boolean;
  }[];
  public dealerSeat?: number | null;
  public hand?: string[];
  public handId?: string | null;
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
  public smallBlindSeat?: number | null;
  public status!: MinPokerGameStatus;
  public tableSize!: number;
  public serverTimeMs?: number;
}
