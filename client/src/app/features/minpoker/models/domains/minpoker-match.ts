import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum';
import { MinPokerMatchObserver } from './minpoker-match-observer';
import { MinPokerMatchPlayer } from './minpoker-match-player';
import { MinPokerBetAction } from '../enums/minpoker-bet-action.enum';
import { MinPokerBettingStreet } from '../enums/minpoker-betting-street.enum';

export class MinPokerMatch {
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
  public hand: string[] = [];
  public handId: string | null = null;
  public handWinnerId: string | null = null;
  public revealedHands: { participantId: string; name: string; cards: string[] }[] = [];
  public id: string = '';
  public isOwner: boolean = false;
  public legalActions: MinPokerBetAction[] = [];
  public lastFullRaise: number = 0;
  public maxBet: number = 0;
  public minBet: number = 0;
  public minRaiseTo: number = 0;
  public name: string = '';
  public observerIds: string[] = [];
  public observers: MinPokerMatchObserver[] = [];
  public ownParticipantId: string | null = null;
  public pot: number = 0;
  public players: (MinPokerMatchPlayer | null)[] = [];
  public smallBlind: number = 0;
  public smallBlindSeat: number | null = null;
  public status: MinPokerGameStatus = MinPokerGameStatus.Waiting;
  public updatedAtMs: number = 0;
  public tableSize: number = 0;
  public turnId: number = 0;
  public runoutRemainingMs: number = 0;

  constructor(init?: Partial<MinPokerMatch>) {
    if (init) {
      Object.assign(this, init);
    }
  }
}
