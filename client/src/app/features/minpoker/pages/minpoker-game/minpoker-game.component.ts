import { Component, OnDestroy, OnInit, Signal, WritableSignal, computed, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LoggerService } from '../../../../core/logging/services/logger.service';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { DialogComponent } from '../../../../shared/components/dialog/dialog.component';
import { H2Component } from '../../../../shared/components/h2/h2.component';
import { InputComponent } from '../../../../shared/components/input/input.component';
import { PlayingCardComponent } from '../../../../shared/components/playing-card/playing-card.component';
import { Color } from '../../../../shared/enums/color.enum';
import { CanLeaveGame } from '../../../../shared/guards/leave-game.guard';
import { MinFactoryNameValidator } from '../../../../shared/validators/minfactory-name.validator';
import { MinPokerGameStatus } from '../../models/enums/minpoker-game-status.enum';
import { MinPokerBetAction } from '../../models/enums/minpoker-bet-action.enum';
import { MinPokerBettingStreet } from '../../models/enums/minpoker-betting-street.enum';
import { MinPokerParticipantAction } from '../../models/enums/minpoker-participant-action.enum';
import { MinPokerGameSeatVm, MinPokerGameVm } from '../../models/viewmodels/minpoker-game.vm';
import { MinPokerMultiplayerService } from '../../services/minpoker-multiplayer.service';

@Component({
  selector: 'minpoker-game',
  templateUrl: './minpoker-game.component.html',
  styleUrls: ['./minpoker-game.component.scss'],
  host: { class: 'block h-full w-full' },
  imports: [ButtonComponent, DialogComponent, H2Component, InputComponent, PlayingCardComponent, ReactiveFormsModule],
})
export class MinPokerGameComponent implements OnInit, OnDestroy, CanLeaveGame {
  public readonly Color: typeof Color = Color;
  public readonly MinPokerGameStatus: typeof MinPokerGameStatus = MinPokerGameStatus;
  public readonly MinPokerBetAction: typeof MinPokerBetAction = MinPokerBetAction;
  public readonly MinPokerBettingStreet: typeof MinPokerBettingStreet = MinPokerBettingStreet;
  public readonly MinPokerParticipantAction: typeof MinPokerParticipantAction = MinPokerParticipantAction;
  private readonly logger: LoggerService = new LoggerService(MinPokerGameComponent.name);

  public readonly isObserver: Signal<boolean> = computed(() => this.multiplayerService.game().isObserver);
  public readonly isOwner: Signal<boolean> = computed(() => this.multiplayerService.game().isOwner);
  public readonly gameStatus: Signal<MinPokerGameStatus> = computed(() => this.multiplayerService.game().status);
  private readonly currentTimeMs: WritableSignal<number> = signal(Date.now());
  public readonly timerText: Signal<string> = computed(() => {
    const game: MinPokerGameVm = this.game();
    if (!game.handId) {
      return '';
    }

    const elapsedSinceUpdate: number =
      game.status === MinPokerGameStatus.Active ? Math.max(0, this.currentTimeMs() - game.updatedAtMs) : 0;
    return `Level ${game.blindLevel} · ${this.formatDuration(game.blindLevelRemainingMs - elapsedSinceUpdate)} bis zum Levelwechsel · Turnierzeit ${this.formatDuration(game.activeTimeMs + elapsedSinceUpdate)}`;
  });
  public readonly runoutTimerText: Signal<string> = computed(() => {
    const game: MinPokerGameVm = this.game();
    const elapsed: number =
      game.status === MinPokerGameStatus.Active ? Math.max(0, this.currentTimeMs() - game.updatedAtMs) : 0;
    return `${Math.ceil(Math.max(0, game.runoutRemainingMs - elapsed) / 1000)} s`;
  });
  public readonly canStart: Signal<boolean> = computed(() => {
    const game = this.multiplayerService.game();
    return (
      game.isOwner &&
      game.status === MinPokerGameStatus.Waiting &&
      game.seats.filter((seat) => seat?.connected).length >= 2
    );
  });
  public readonly gameName: Signal<string> = computed(
    () => this.multiplayerService.game().gameName || 'Partie wird geladen …',
  );
  public readonly errorMessage: Signal<string>;
  public readonly statusMessage: Signal<string>;
  public readonly opponents: Signal<(MinPokerGameSeatVm | null)[]> = computed(() => {
    const seats: (MinPokerGameSeatVm | null)[] = this.multiplayerService.game().seats;
    return Array.from({ length: 6 }, (_: unknown, seatIndex: number) => seats[seatIndex] ?? null);
  });
  public readonly observers = computed(() => this.multiplayerService.game().observers);
  public readonly bannedParticipants = computed(() => this.multiplayerService.game().bannedParticipants);
  public readonly playerId: Signal<string>;
  public readonly game: Signal<MinPokerGameVm>;
  public readonly actionPending: Signal<boolean>;
  public readonly needsActionSync: Signal<boolean>;
  public readonly actionDisabled: Signal<boolean>;

  public isLeaveDialogOpen: WritableSignal<boolean> = signal(false);
  public isSeatDialogOpen: WritableSignal<boolean> = signal(false);
  public isJoinDialogOpen: WritableSignal<boolean> = signal(true);
  public joinFormGroup: FormGroup = new FormGroup({});
  public readonly betAmountInput = new FormControl(0, { nonNullable: true });
  public selectedSeatIndex: WritableSignal<number> = signal(-1);
  private connectionStarted: boolean = false;
  private displayTimerId: ReturnType<typeof setInterval> | null = null;

  private leaveConfirmationResolver: ((value: boolean) => void) | null = null;

  constructor(
    private readonly activatedRoute: ActivatedRoute,
    private readonly formBuilder: FormBuilder,
    private readonly multiplayerService: MinPokerMultiplayerService,
    private readonly router: Router,
    public readonly routingService: RoutingService,
  ) {
    this.errorMessage = this.multiplayerService.errorMessage;
    this.playerId = this.multiplayerService.playerId;
    this.statusMessage = this.multiplayerService.statusMessage;
    this.game = this.multiplayerService.game;
    this.actionPending = this.multiplayerService.actionPending;
    this.needsActionSync = this.multiplayerService.needsActionSync;
    this.actionDisabled = computed(() => this.actionPending() || this.needsActionSync());
    this.joinFormGroup = this.createJoinFormGroup();
  }

  public get joinName(): FormControl {
    this.logger.debug(`START joinName()`);
    try {
      return this.joinFormGroup.get('name') as FormControl<string>;
    } finally {
      this.logger.debug(`END joinName(...)`);
    }
  }

  public ngOnInit(): void {
    this.logger.debug(`START ngOnInit()`);
    const id: string = this.activatedRoute.snapshot.paramMap.get('id') ?? '';
    this.multiplayerService.setGameId(id);
    const navigationState = this.router.getCurrentNavigation()?.extras.state ?? globalThis.history.state;
    if (navigationState?.['minPokerManagerOnly'] === true) {
      this.manageLobby();
    }
    this.displayTimerId = setInterval(() => this.currentTimeMs.set(Date.now()), 1000);
    this.logger.debug(`END ngOnInit(...)`);
  }

  public ngOnDestroy(): void {
    this.logger.debug(`START ngOnDestroy()`);
    this.multiplayerService.disconnect();
    if (this.displayTimerId !== null) {
      clearInterval(this.displayTimerId);
      this.displayTimerId = null;
    }
    this.leaveConfirmationResolver?.(false);
    this.leaveConfirmationResolver = null;
    this.logger.debug(`END ngOnDestroy(...)`);
  }

  public canDeactivate(): Promise<boolean> {
    this.logger.debug(`START canDeactivate()`);
    if (!this.connectionStarted || this.errorMessage() || !this.playerId()) {
      return Promise.resolve(true);
    }
    this.leaveConfirmationResolver?.(false);
    this.closeSeatDialog();
    this.isLeaveDialogOpen.set(true);
    try {
      return new Promise<boolean>((resolve) => {
        this.leaveConfirmationResolver = resolve;
      });
    } finally {
      this.logger.debug(`END canDeactivate(...)`);
    }
  }

  public cancelLeave(): void {
    this.logger.debug(`START cancelLeave()`);
    this.isLeaveDialogOpen.set(false);
    this.leaveConfirmationResolver?.(false);
    this.leaveConfirmationResolver = null;
    this.logger.debug(`END cancelLeave(...)`);
  }

  public closeSeatDialog(): void {
    this.logger.debug(`START closeSeatDialog()`);
    this.isSeatDialogOpen.set(false);
    this.selectedSeatIndex.set(-1);
    this.logger.debug(`END closeSeatDialog(...)`);
  }

  public async confirmLeave(): Promise<void> {
    this.logger.debug(`START confirmLeave()`);
    const left: boolean = await this.multiplayerService.leaveGame();
    if (!left) {
      return;
    }
    this.isLeaveDialogOpen.set(false);
    this.leaveConfirmationResolver?.(true);
    this.leaveConfirmationResolver = null;
    this.logger.debug(`END confirmLeave(...)`);
  }

  public openSeatDialog(seatIndex: number): void {
    this.logger.debug(`START openSeatDialog(seatIndex: ${seatIndex})`);
    if (!this.isObserver()) {
      this.logger.debug(`END openSeatDialog(...)`);
      return;
    }

    if (seatIndex < 0 || seatIndex >= this.opponents().length || this.opponents()[seatIndex]) {
      this.logger.debug(`END openSeatDialog(...)`);
      return;
    }
    this.selectedSeatIndex.set(seatIndex);
    this.isSeatDialogOpen.set(true);
    this.logger.debug(`END openSeatDialog(...)`);
  }

  public seatGame(): void {
    this.logger.debug(`START seatGame()`);
    if (this.selectedSeatIndex() === -1) {
      this.logger.debug(`END seatGame(...)`);
      return;
    }
    this.multiplayerService.seatGame(this.selectedSeatIndex());
    this.closeSeatDialog();
    this.logger.debug(`END seatGame(...)`);
  }

  public manageParticipant(participantId: string, action: MinPokerParticipantAction): void {
    this.multiplayerService.manageParticipant(participantId, action);
  }

  public startGame(): void {
    if (this.canStart()) {
      this.multiplayerService.startGame();
    }
  }

  public pauseGame(): void {
    this.multiplayerService.pauseGame();
  }

  public resumeGame(): void {
    this.multiplayerService.resumeGame();
  }

  public submitBetAction(action: MinPokerBetAction): void {
    if (this.actionDisabled() || !this.game().legalActions.includes(action)) {
      return;
    }

    if (action === MinPokerBetAction.Bet || action === MinPokerBetAction.Raise) {
      if (!this.isBetAmountAllowed(action)) {
        return;
      }
      this.multiplayerService.betAction(action, this.betAmountInput.value);
      return;
    }

    this.multiplayerService.betAction(action);
  }

  public isBetAmountAllowed(action: MinPokerBetAction.Bet | MinPokerBetAction.Raise): boolean {
    const game: MinPokerGameVm = this.game();
    const totalBet: number = this.betAmountInput.value;
    const minBet: number = action === MinPokerBetAction.Bet ? game.minBet : game.minRaiseTo;
    return (
      Number.isInteger(totalBet) &&
      totalBet > game.currentBet &&
      totalBet <= game.maxBet &&
      (totalBet >= minBet || totalBet === game.maxBet)
    );
  }

  public syncActionState(): void {
    if (this.needsActionSync()) {
      this.multiplayerService.syncGame();
    }
  }

  public manageLobby(): void {
    this.connectionStarted = true;
    this.isJoinDialogOpen.set(false);
    void this.multiplayerService.connect('', true);
  }

  public openJoinDialog(): void {
    this.isJoinDialogOpen.set(true);
  }

  public joinGame(): void {
    this.logger.debug(`START joinGame()`);
    if (this.joinFormGroup.invalid) {
      this.logger.debug(`END joinGame(...)`);
      return;
    }

    this.connectionStarted = true;
    this.isJoinDialogOpen.set(false);
    void this.multiplayerService.connect(this.joinName.value.trim());
    this.logger.debug(`END joinGame(...)`);
  }

  public shareGameUrl(): void {
    this.logger.debug(`START shareGameUrl()`);
    void navigator.clipboard.writeText(globalThis.location.href);
    this.logger.debug(`END shareGameUrl(...)`);
  }

  private createJoinFormGroup(): FormGroup {
    this.logger.debug(`START createJoinFormGroup()`);
    try {
      return this.formBuilder.group({
        name: ['', [MinFactoryNameValidator.validator]],
      });
    } finally {
      this.logger.debug(`END createJoinFormGroup(...)`);
    }
  }

  private formatDuration(durationMs: number): string {
    const totalSeconds: number = Math.floor(Math.max(0, durationMs) / 1000);
    const minutes: number = Math.floor(totalSeconds / 60);
    const seconds: number = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
}
