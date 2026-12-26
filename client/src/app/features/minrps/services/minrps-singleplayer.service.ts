import { Injectable, Signal, WritableSignal, computed, signal } from '@angular/core';
import { MinRpsMove, MinRpsPlayDto, MinRpsPlayResultDto, MinRpsResult } from '../../../core/generated';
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
  private readonly cachedResultHistory: WritableSignal<MinRpsResult[]> = signal([]);
  private readonly selectedMoveState: WritableSignal<MinRpsMove> = signal(MinRpsMove.None);
  private contextVersion: number = 0;
  private attemptVersion: number = 0;
  private encounterId: string = crypto.randomUUID();
  private roundNumber: number = 1;
  private resultTimer: ReturnType<typeof setTimeout> | null = null;

  public readonly selectedMove: Signal<MinRpsMove> = this.selectedMoveState.asReadonly();
  public readonly game: Signal<MinRpsSingleplayerViewModel> = computed(() => {
    const viewModel: MinRpsSingleplayerViewModel = MinRpsDomainMapper.domainToSingleplayerViewModel(this.cachedGame());
    viewModel.resultHistory = [...this.cachedResultHistory()];
    return viewModel;
  });

  constructor(private readonly playRepository: MinRpsPlayRepository) {}

  public selectMove(move: MinRpsMove): void {
    if (this.cachedGame().player1.move === MinRpsMove.None) {
      this.selectedMoveState.set(move);
    }
  }

  public async playGame(heroMove: MinRpsMove = this.selectedMove()): Promise<void> {
    if (heroMove === MinRpsMove.None || this.cachedGame().player1.move !== MinRpsMove.None) {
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

      const playResultDomain: MinRpsGame = MinRpsDtoMapper.playResultDtoToDomain(playResultDto);
      this.cachedGame.set(playResultDomain);
      this.appendResultToHistory(playResultDomain.result);
      this.resultTimer = setTimeout(() => {
        if (this.isCurrentAttempt(context, encounterId, roundNumber, attempt)) {
          this.cachedGame.set(new MinRpsGame());
          this.selectedMoveState.set(MinRpsMove.None);
          this.roundNumber++;
          this.resultTimer = null;
        }
      }, this.RESULT_PHASE_MS);
    } catch (error: unknown) {
      if (this.isCurrentAttempt(context, encounterId, roundNumber, attempt)) {
        const failedGame: MinRpsGame = new MinRpsGame(this.cachedGame());
        failedGame.player1.move = MinRpsMove.None;
        this.cachedGame.set(failedGame);
      }
      throw error;
    }
  }

  public setupNewGame(resetHistory: boolean = false): void {
    this.contextVersion++;
    this.attemptVersion++;
    this.encounterId = crypto.randomUUID();
    this.roundNumber = 1;
    if (this.resultTimer !== null) {
      clearTimeout(this.resultTimer);
      this.resultTimer = null;
    }
    this.cachedGame.set(new MinRpsGame());
    this.selectedMoveState.set(MinRpsMove.None);

    if (resetHistory) {
      this.cachedResultHistory.set([]);
    }
  }

  private appendResultToHistory(result: MinRpsResult): void {
    if (result === MinRpsResult.None) {
      return;
    }

    this.cachedResultHistory.update((history: MinRpsResult[]) =>
      [...history, result].slice(-this.RESULT_HISTORY_LIMIT),
    );
  }

  private isCurrentAttempt(context: number, encounterId: string, roundNumber: number, attempt: number): boolean {
    return (
      context === this.contextVersion &&
      encounterId === this.encounterId &&
      roundNumber === this.roundNumber &&
      attempt === this.attemptVersion
    );
  }
}
