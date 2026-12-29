import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum.js';
import { MinPokerBetAction } from '../enums/minpoker-bet-action.enum.js';
import { MinPokerBettingStreet } from '../enums/minpoker-betting-street.enum.js';

export class MinPokerUpdatedEvent {
  public bigBlind!: number;
  public bettingStreet?: MinPokerBettingStreet;
  public bannedParticipants!: Array<{ id: string; name: string }>;
  public activeTimeMs?: number;
  public board?: string[];
  public callAmount?: number;
  public blindLevel?: number;
  public blindLevelRemainingMs?: number;
  public bigBlindSeat?: number | null;
  public currentBet?: number;
  public currentTurnSeat?: number | null;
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
  public handWinnerId?: string | null;
  public revealedHands?: Array<{ participantId: string; name: string; cards: string[] }>;
  public isOwner!: boolean;
  public legalActions?: MinPokerBetAction[];
  public lastFullRaise?: number;
  public maxBet?: number;
  public minBet?: number;
  public minRaiseTo?: number;
  public matchId!: string;
  public name!: string;
  public ownParticipantId!: string | null;
  public pot?: number;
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
  public turnId?: number;
  public runoutRemainingMs?: number;
  public serverTimeMs?: number;
}
