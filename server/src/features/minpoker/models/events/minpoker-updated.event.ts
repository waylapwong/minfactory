import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum.js';

export class MinPokerUpdatedEvent {
  public bigBlind!: number;
  public bannedParticipants!: Array<{ id: string; name: string }>;
  public activeTimeMs?: number;
  public board?: string[];
  public blindLevel?: number;
  public blindLevelRemainingMs?: number;
  public bigBlindSeat?: number | null;
  public dealerDraw?: Array<{
    participantId: string;
    seat: number;
    card: string;
    round: number;
    isDealer: boolean;
  }>;
  public dealerSeat?: number | null;
  public hand?: string[];
  public handId?: string | null;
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
    bet?: number;
    allIn?: boolean;
  }>;
  public smallBlind!: number;
  public smallBlindSeat?: number | null;
  public status!: MinPokerGameStatus;
  public tableSize!: number;
  public serverTimeMs?: number;
}
