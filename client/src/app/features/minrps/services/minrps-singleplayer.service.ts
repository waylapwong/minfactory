import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, Signal, WritableSignal, computed, signal } from '@angular/core';
import { MinRpsMove, MinRpsPlayDto, MinRpsPlayResultDto, MinRpsResult } from '../../../core/generated';
import { LoggerService } from '../../../core/logging/services/logger.service';
import { MinFactoryHealthRepository } from '../../minfactory/repositories/minfactory-health.repository';
import { MinRpsDomainMapper } from '../mapper/minrps-domain.mapper';
import { MinRpsDtoMapper } from '../mapper/minrps-dto.mapper';
import { MinRpsGame } from '../models/domains/minrps-game';
import { MinRpsSingleplayerViewModel } from '../models/viewmodels/minrps-singleplayer.viewmodel';
import { MinRpsPlayRepository } from '../repositories/minrps-play.repository';

@Injectable({
  providedIn: 'root',
})
export class MinRpsSingleplayerService {
  private readonly RESULT_PHASE_MS = 3000;
  private readonly RESULT_HISTORY_LIMIT = 10;
  private readonly cachedGame: WritableSignal<MinRpsGame> = signal(new MinRpsGame());
  private readonly selectedMoveState: WritableSignal<MinRpsMove> = signal(MinRpsMove.None);
  private readonly isUnavailableState: WritableSignal<boolean> = signal(false);
  private readonly isAvailabilityCheckPendingState: WritableSignal<boolean> = signal(false);
  private readonly availabilityErrorState: WritableSignal<string | null> = signal(null);
  private readonly isCompatibilityErrorState: WritableSignal<boolean> = signal(false);
  private readonly logger: LoggerService = new LoggerService('MinRpsSingleplayerService');
  private contextVersion: number = 0;
  private attemptVersion: number = 0;
  private availabilityAttemptVersion: number = 0;
  private encounterId: string = crypto.randomUUID();
  private roundNumber: number = 1;
  private resultTimer: ReturnType<typeof setTimeout> | null = null;

  public readonly selectedMove: Signal<MinRpsMove> = this.selectedMoveState.asReadonly();
  public readonly isUnavailable: Signal<boolean> = this.isUnavailableState.asReadonly();
  public readonly isAvailabilityCheckPending: Signal<boolean> = this.isAvailabilityCheckPendingState.asReadonly();
  public readonly availabilityError: Signal<string | null> = this.availabilityErrorState.asReadonly();
  public readonly isCompatibilityError: Signal<boolean> = this.isCompatibilityErrorState.asReadonly();
  public readonly game: Signal<MinRpsSingleplayerViewModel> = computed(() =>
    MinRpsDomainMapper.domainToSingleplayerViewModel(this.cachedGame()),
  );

  constructor(
    private readonly playRepository: MinRpsPlayRepository,
    private readonly healthRepository: MinFactoryHealthRepository,
  ) {}

  public selectMove(move: MinRpsMove): void {
    if (this.cachedGame().player1.move === MinRpsMove.None && move !== MinRpsMove.None) {
      this.selectedMoveState.set(move);
    }
  }

  public async playGame(heroMove: MinRpsMove = this.selectedMove()): Promise<void> {
    if (
      heroMove === MinRpsMove.None ||
      this.cachedGame().player1.move !== MinRpsMove.None ||
      this.isUnavailable() ||
      this.isAvailabilityCheckPending()
    ) {
      return;
    }

    this.selectedMoveState.set(heroMove);
    const context: number = this.contextVersion;
    const encounterId: string = this.encounterId;
    const roundNumber: number = this.roundNumber;
    const attempt: number = ++this.attemptVersion;
    const pendingGame: MinRpsGame = new MinRpsGame(this.cachedGame());
    pendingGame.player1.move = heroMove;
    this.cachedGame.set(pendingGame);

    try {
      const playDto: MinRpsPlayDto = MinRpsDomainMapper.domainToPlayDto(pendingGame);
      const playResultDto: MinRpsPlayResultDto = await this.playRepository.play(playDto);
      if (!this.isCurrentAttempt(context, encounterId, roundNumber, attempt)) {
        return;
      }

      if (!this.isCompatiblePlayResult(playResultDto, heroMove)) {
        this.discardCurrentRound();
        this.setUnavailable(
          'Die Spiel-API ist nicht kompatibel. Lade die Anwendung neu, bevor du weiterspielst.',
          true,
        );
        return;
      }

      const playResultDomain: MinRpsGame = MinRpsDtoMapper.playResultDtoToDomain(playResultDto);
      playResultDomain.resultHistory = [...this.cachedGame().resultHistory];
      this.appendResultToHistory(playResultDomain.result, playResultDomain);
      this.cachedGame.set(playResultDomain);
      this.resultTimer = setTimeout(() => {
        if (this.isCurrentAttempt(context, encounterId, roundNumber, attempt)) {
          const nextRound: MinRpsGame = new MinRpsGame();
          nextRound.resultHistory = [...this.cachedGame().resultHistory];
          this.cachedGame.set(nextRound);
          this.selectedMoveState.set(MinRpsMove.None);
          this.roundNumber++;
          this.attemptVersion++;
          this.resultTimer = null;
        }
      }, this.RESULT_PHASE_MS);
    } catch (error: unknown) {
      if (!this.isCurrentAttempt(context, encounterId, roundNumber, attempt)) {
        return;
      }

      if (this.isCompatibilityFailure(error)) {
        this.discardCurrentRound();
        this.setUnavailable(
          'Die Spiel-API ist nicht kompatibel. Lade die Anwendung neu, bevor du weiterspielst.',
          true,
        );
        this.logger.warn('Singleplayer request failed because the play endpoint is incompatible.');
        return;
      }

      if (this.isKnownRejection(error)) {
        const failedGame: MinRpsGame = new MinRpsGame(this.cachedGame());
        failedGame.player1.move = MinRpsMove.None;
        this.cachedGame.set(failedGame);
        this.setUnavailable('Der Zug wurde abgelehnt. Prüfe die Verbindung, bevor du fortfährst.');
      } else {
        this.discardCurrentRound();
        this.setUnavailable('Der Ausgang des Spielzugs ist unklar. Die Runde wurde verworfen.');
      }
      this.logger.warn(
        error instanceof HttpErrorResponse
          ? `Singleplayer request failed with HTTP ${error.status}.`
          : 'Singleplayer request failed before a result was confirmed.',
      );
    }
  }

  public async checkAvailability(): Promise<void> {
    if (!this.isUnavailable() || this.isCompatibilityError() || this.isAvailabilityCheckPending()) {
      return;
    }

    const context: number = this.contextVersion;
    const attempt: number = ++this.availabilityAttemptVersion;
    this.isAvailabilityCheckPendingState.set(true);

    try {
      await this.healthRepository.check();
      if (context !== this.contextVersion || attempt !== this.availabilityAttemptVersion) {
        return;
      }

      this.isUnavailableState.set(false);
      this.availabilityErrorState.set(null);
    } catch (error: unknown) {
      if (context !== this.contextVersion || attempt !== this.availabilityAttemptVersion) {
        return;
      }

      if (this.isCompatibilityFailure(error)) {
        this.setUnavailable(
          'Der Health-Endpunkt ist nicht kompatibel. Lade die Anwendung neu, bevor du weiterspielst.',
          true,
        );
      } else {
        this.availabilityErrorState.set('Die Verbindung ist weiterhin nicht verfügbar. Du kannst es erneut versuchen.');
      }
      this.logger.warn(
        error instanceof HttpErrorResponse ? `Health check failed with HTTP ${error.status}.` : 'Health check failed.',
      );
    } finally {
      if (context === this.contextVersion && attempt === this.availabilityAttemptVersion) {
        this.isAvailabilityCheckPendingState.set(false);
      }
    }
  }

  public setupNewGame(resetHistory: boolean = false): void {
    this.contextVersion++;
    this.attemptVersion++;
    this.availabilityAttemptVersion++;
    this.encounterId = crypto.randomUUID();
    this.roundNumber = 1;
    if (this.resultTimer !== null) {
      clearTimeout(this.resultTimer);
      this.resultTimer = null;
    }
    const newGame: MinRpsGame = new MinRpsGame();
    if (!resetHistory) {
      newGame.resultHistory = [...this.cachedGame().resultHistory];
    }
    this.cachedGame.set(newGame);
    this.selectedMoveState.set(MinRpsMove.None);
    this.isUnavailableState.set(false);
    this.isAvailabilityCheckPendingState.set(false);
    this.availabilityErrorState.set(null);
    this.isCompatibilityErrorState.set(false);
  }

  private appendResultToHistory(result: MinRpsResult, game: MinRpsGame): void {
    if (result === MinRpsResult.None) {
      return;
    }

    game.resultHistory = [...game.resultHistory, result].slice(-this.RESULT_HISTORY_LIMIT);
  }

  private isCurrentAttempt(context: number, encounterId: string, roundNumber: number, attempt: number): boolean {
    return (
      context === this.contextVersion &&
      encounterId === this.encounterId &&
      roundNumber === this.roundNumber &&
      attempt === this.attemptVersion
    );
  }

  private isCompatiblePlayResult(value: MinRpsPlayResultDto, expectedMove: MinRpsMove): boolean {
    return (
      value !== null &&
      typeof value === 'object' &&
      value.player1Move === expectedMove &&
      value.player2Move !== MinRpsMove.None &&
      [MinRpsMove.Rock, MinRpsMove.Paper, MinRpsMove.Scissors].includes(value.player2Move) &&
      value.result !== MinRpsResult.None &&
      [MinRpsResult.Player1, MinRpsResult.Player2, MinRpsResult.Draw].includes(value.result)
    );
  }

  private isKnownRejection(error: unknown): boolean {
    return error instanceof HttpErrorResponse && (error.status === 400 || error.status === 409);
  }

  private isCompatibilityFailure(error: unknown): boolean {
    return error instanceof HttpErrorResponse && [404, 405, 406, 415, 426].includes(error.status);
  }

  private discardCurrentRound(): void {
    this.attemptVersion++;
    this.roundNumber++;
    if (this.resultTimer !== null) {
      clearTimeout(this.resultTimer);
      this.resultTimer = null;
    }
    const nextRound: MinRpsGame = new MinRpsGame();
    nextRound.resultHistory = [...this.cachedGame().resultHistory];
    this.cachedGame.set(nextRound);
    this.selectedMoveState.set(MinRpsMove.None);
  }

  private setUnavailable(message: string, compatibilityError: boolean = false): void {
    this.isUnavailableState.set(true);
    this.availabilityErrorState.set(message);
    this.isCompatibilityErrorState.set(compatibilityError);
  }
}
