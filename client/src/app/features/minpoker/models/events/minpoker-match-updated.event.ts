import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum';
import { MinPokerBetAction } from '../enums/minpoker-bet-action.enum';
import { MinPokerBettingStreet } from '../enums/minpoker-betting-street.enum';

export interface MinPokerMatchUpdatedPlayerEvent {
  id: string;
  name: string;
  seat: number;
  stack: number;
  connected: boolean;
  bet?: number;
  allIn?: boolean;
  folded?: boolean;
  handContribution?: number;
}

export class MinPokerMatchUpdatedEvent {
  public bigBlind!: number;
  public bettingStreet?: MinPokerBettingStreet;
  public bannedParticipants!: { id: string; name: string }[];
  public activeTimeMs?: number;
  public board?: string[];
  public callAmount?: number;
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
  public currentBet?: number;
  public currentTurnSeat?: number | null;
  public hand?: string[];
  public handId?: string | null;
  public handWinnerId?: string | null;
  public revealedHands?: { participantId: string; name: string; cards: string[] }[];
  public legalActions?: MinPokerBetAction[];
  public lastFullRaise?: number;
  public maxBet?: number;
  public minBet?: number;
  public minRaiseTo?: number;
  public isOwner!: boolean;
  public matchId!: string;
  public name!: string;
  public ownParticipantId!: string | null;
  public pot?: number;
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
  public turnId?: number;
  public runoutRemainingMs?: number;
  public serverTimeMs?: number;
}
