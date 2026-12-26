import { MinRpsResult } from '../enums/minrps-game-result.enum.js';
import { MinRpsMatchPhase } from '../enums/minrps-match-phase.enum.js';
import { MinRpsMove } from '../enums/minrps-move.enum.js';

export class MinRpsMatchUpdatedPayload {
  public matchId: string;
  public encounterId: string;
  public phase: MinRpsMatchPhase;
  public roundNumber: number;
  public observers: string[];
  public player1HasSelectedMove: boolean;
  public player1Id: string;
  public player1IsSeated: boolean;
  public player1Move: MinRpsMove;
  public player1Name: string;
  public player2HasSelectedMove: boolean;
  public player2Id: string;
  public player2IsSeated: boolean;
  public player2Move: MinRpsMove;
  public player2Name: string;
  public result: MinRpsResult;
  public resultHistory: MinRpsResult[];
}
