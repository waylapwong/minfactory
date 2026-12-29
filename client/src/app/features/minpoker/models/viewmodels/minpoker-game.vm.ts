import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum';
import { MinPokerBetAction } from '../enums/minpoker-bet-action.enum';
import { MinPokerBettingStreet } from '../enums/minpoker-betting-street.enum';

export class MinPokerGameSeatVm {
  public connected: boolean = false;
  public id: string = '';
  public name: string = '';
  public seat: number = -1;
  public stack: number = 0;
  public allIn: boolean = false;
  public folded: boolean = false;
  public bet: number = 0;
  public handContribution: number = 0;
}

export class MinPokerGameVm {
  public bigBlind: number = 0;
  public bettingStreet: MinPokerBettingStreet = MinPokerBettingStreet.Complete;
  public activeTimeMs: number = 0;
  public bannedParticipants: { id: string; name: string }[] = [];
  public board: string[] = [];
  public callAmount: number = 0;
  public bigBlindSeat: number | null = null;
  public blindLevel: number = 1;
  public blindLevelRemainingMs: number = 600000;
  public dealerDraw: {
    participantId: string;
    seat: number;
    card: string;
    round: number;
    isDealer: boolean;
  }[] = [];
  public dealerSeat: number | null = null;
  public currentBet: number = 0;
  public currentTurnSeat: number | null = null;
  public gameId: string = '';
  public gameName: string = '';
  public hand: string[] = [];
  public handId: string | null = null;
  public handWinnerId: string | null = null;
  public revealedHands: { participantId: string; name: string; cards: string[] }[] = [];
  public legalActions: MinPokerBetAction[] = [];
  public lastFullRaise: number = 0;
  public maxBet: number = 0;
  public minBet: number = 0;
  public minRaiseTo: number = 0;
  public isObserver: boolean = true;
  public isOwner: boolean = false;
  public observers: { id: string; name: string; connected: boolean }[] = [];
  public pot: number = 0;
  public seats: (MinPokerGameSeatVm | null)[] = [];
  public smallBlind: number = 0;
  public smallBlindSeat: number | null = null;
  public status: MinPokerGameStatus = MinPokerGameStatus.Waiting;
  public tableSize: number = 0;
  public updatedAtMs: number = 0;
  public turnId: number = 0;
  public runoutRemainingMs: number = 0;
}
