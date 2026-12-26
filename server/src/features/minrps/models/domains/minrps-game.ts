import { GameRuleException } from '../../../../shared/exceptions/game-rule.exception.js';
import { MinRpsResult } from '../enums/minrps-game-result.enum.js';
import { MinRpsMove } from '../enums/minrps-move.enum.js';
import { MinRpsPlayer } from './minrps-player.js';
import { MinRpsErrorCode } from '../../errors/error-codes/minrps-error-codes.js';

export class MinRpsGame {
  private readonly RESULT_HISTORY_LIMIT = 10;

  public createdAt: Date = new Date();
  public id: string = crypto.randomUUID();
  public name: string = '';
  public observers: Map<string, MinRpsPlayer> = new Map<string, MinRpsPlayer>();
  public player1: MinRpsPlayer = new MinRpsPlayer();
  public player2: MinRpsPlayer = new MinRpsPlayer();
  public resultHistory: MinRpsResult[] = [];

  public addObserver(observerId: string): void {
    const observer: MinRpsPlayer = new MinRpsPlayer();
    observer.id = observerId;
    this.observers.set(observerId, observer);
  }

  public appendResultToHistory(result: MinRpsResult): void {
    if (result === MinRpsResult.None) {
      return;
    }

    this.resultHistory = [...this.resultHistory, result].slice(-this.RESULT_HISTORY_LIMIT);
  }

  public getResult(): MinRpsResult {
    this.checkRules();
    const player1Move: MinRpsMove = this.player1.move;
    const player2Move: MinRpsMove = this.player2.move;
    if (player1Move === player2Move) {
      return MinRpsResult.Draw;
    } else {
      return player1Move === this.mapToWinningMove(player2Move) ? MinRpsResult.Player1 : MinRpsResult.Player2;
    }
  }

  public isGameReady(): boolean {
    try {
      this.checkRules();
      return true;
    } catch {
      return false;
    }
  }

  public isObserver(observerId: string): boolean {
    return this.observers.has(observerId);
  }

  public isEmpty(): boolean {
    return this.observers.size === 0 && this.player1.id === '' && this.player2.id === '';
  }

  public isPlayer1(playerId: string): boolean {
    return this.player1.id === playerId;
  }

  public isPlayer2(playerId: string): boolean {
    return this.player2.id === playerId;
  }

  public removeObserver(observerId: string): void {
    this.observers.delete(observerId);
  }

  public removePlayer(playerId: string): void {
    if (this.isPlayer1(playerId)) {
      this.removePlayer1();
    } else if (this.isPlayer2(playerId)) {
      this.removePlayer2();
    } else if (this.isObserver(playerId)) {
      this.removeObserver(playerId);
    }
  }

  public removePlayer1(): void {
    this.player1 = new MinRpsPlayer();
    this.resetPlayerMoves();
    this.resultHistory = [];
  }

  public removePlayer2(): void {
    this.player2 = new MinRpsPlayer();
    this.resetPlayerMoves();
    this.resultHistory = [];
  }

  public resetPlayer1Move(): void {
    this.player1.move = MinRpsMove.None;
  }

  public resetPlayer2Move(): void {
    this.player2.move = MinRpsMove.None;
  }

  public resetPlayerMoves(): void {
    this.resetPlayer1Move();
    this.resetPlayer2Move();
  }

  public seatPlayer(playerId: string, seat: 1 | 2): void {
    if (seat === 1 && this.player1.id !== '') {
      throw new GameRuleException(MinRpsErrorCode.Match.SeatOccupied);
    }
    if (seat === 2 && this.player2.id !== '') {
      throw new GameRuleException(MinRpsErrorCode.Match.SeatOccupied);
    }
    if (!this.isObserver(playerId)) {
      throw new GameRuleException(MinRpsErrorCode.Match.InvalidRole);
    }

    const player: MinRpsPlayer = new MinRpsPlayer();
    player.id = playerId;
    player.name = `Spieler ${seat}`;
    if (seat === 1) {
      this.setPlayer1(player);
    }
    if (seat === 2) {
      this.setPlayer2(player);
    }
    this.removeObserver(playerId);
  }

  public setPlayer1(player: MinRpsPlayer): void {
    this.player1 = player;
  }

  public setPlayer1Move(move: MinRpsMove): void {
    if (this.player1) {
      this.player1.move = move;
    }
  }

  public setPlayer2(player: MinRpsPlayer): void {
    this.player2 = player;
  }

  public setPlayer2Move(move: MinRpsMove): void {
    if (this.player2) {
      this.player2.move = move;
    }
  }

  private checkRules(): void {
    if (!this.player1.id || !this.player2.id) {
      throw new GameRuleException('Both players must be seated to determine the result');
    }
    if (this.player1.move === MinRpsMove.None || this.player2.move === MinRpsMove.None) {
      throw new GameRuleException('Player must select a move');
    }
  }

  private mapToWinningMove(losingMove: MinRpsMove): MinRpsMove {
    switch (losingMove) {
      case MinRpsMove.Rock:
        return MinRpsMove.Paper;
      case MinRpsMove.Paper:
        return MinRpsMove.Scissors;
      case MinRpsMove.Scissors:
        return MinRpsMove.Rock;
      default:
        return MinRpsMove.None;
    }
  }
}
