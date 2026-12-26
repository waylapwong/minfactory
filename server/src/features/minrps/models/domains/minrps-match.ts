import { GameRuleException } from '../../../../shared/exceptions/game-rule.exception.js';
import { MinRpsErrorCode } from '../../errors/error-codes/minrps-error-codes.js';
import { MinRpsGame } from './minrps-game.js';
import { MinRpsMatchPhase } from '../enums/minrps-match-phase.enum.js';
import { MinRpsMove } from '../enums/minrps-move.enum.js';
import { MinRpsPlayer } from './minrps-player.js';
import { MinRpsResult } from '../enums/minrps-game-result.enum.js';
import { MinRpsResultRule } from './minrps-result-rule.js';

export class MinRpsMatch extends MinRpsGame {
  public encounterId: string = '';
  public phase: MinRpsMatchPhase = MinRpsMatchPhase.Waiting;
  public result: MinRpsResult = MinRpsResult.None;
  public roundNumber: number = 0;

  public override removePlayer(playerId: string): void {
    const wasPlayer: boolean = this.isPlayer1(playerId) || this.isPlayer2(playerId);
    super.removePlayer(playerId);
    if (wasPlayer) {
      this.endEncounter();
    }
  }

  public override seatPlayer(playerId: string, seat: 1 | 2): void {
    super.seatPlayer(playerId, seat);
    if (this.player1.id !== '' && this.player2.id !== '') {
      this.startEncounter();
    }
  }

  public releasePlayer(playerId: string): void {
    if (!this.isPlayer1(playerId) && !this.isPlayer2(playerId)) {
      throw new GameRuleException(MinRpsErrorCode.Match.InvalidRole);
    }
    this.addObserver(playerId);
    this.removePlayer(playerId);
  }

  public play(playerId: string, move: MinRpsMove, encounterId: string, roundNumber: number): void {
    if (
      this.phase !== MinRpsMatchPhase.Playing ||
      encounterId !== this.encounterId ||
      roundNumber !== this.roundNumber
    ) {
      throw new GameRuleException(MinRpsErrorCode.Match.StaleRound);
    }

    const player: MinRpsPlayer | null = this.getPlayer(playerId);
    if (!player) {
      throw new GameRuleException(MinRpsErrorCode.Match.InvalidRole);
    }
    if (player.move !== MinRpsMove.None) {
      throw new GameRuleException(MinRpsErrorCode.Match.MoveAlreadySubmitted);
    }
    if (![MinRpsMove.Rock, MinRpsMove.Paper, MinRpsMove.Scissors].includes(move)) {
      throw new GameRuleException(MinRpsErrorCode.Match.InvalidMove);
    }

    player.move = move;
    if (this.player1.move !== MinRpsMove.None && this.player2.move !== MinRpsMove.None) {
      this.result = MinRpsResultRule.determine(this.player1.move, this.player2.move);
      this.appendResultToHistory(this.result);
      this.phase = MinRpsMatchPhase.Result;
    }
  }

  public advanceRound(encounterId: string, roundNumber: number): boolean {
    if (
      this.phase !== MinRpsMatchPhase.Result ||
      encounterId !== this.encounterId ||
      roundNumber !== this.roundNumber
    ) {
      return false;
    }

    this.roundNumber++;
    this.result = MinRpsResult.None;
    this.resetPlayerMoves();
    this.phase = MinRpsMatchPhase.Playing;
    return true;
  }

  private startEncounter(): void {
    this.encounterId = crypto.randomUUID();
    this.roundNumber = 1;
    this.resultHistory = [];
    this.result = MinRpsResult.None;
    this.resetPlayerMoves();
    this.phase = MinRpsMatchPhase.Playing;
  }

  private endEncounter(): void {
    this.encounterId = '';
    this.roundNumber = 0;
    this.result = MinRpsResult.None;
    this.resultHistory = [];
    this.resetPlayerMoves();
    this.phase = MinRpsMatchPhase.Waiting;
  }

  private getPlayer(playerId: string): MinRpsPlayer | null {
    if (this.isPlayer1(playerId)) {
      return this.player1;
    }
    if (this.isPlayer2(playerId)) {
      return this.player2;
    }
    return null;
  }
}
