import { Component, OnDestroy, OnInit, Signal, WritableSignal, computed, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MinRpsMove, MinRpsResult } from '../../../../core/generated';
import { LoggerService } from '../../../../core/logging/services/logger.service';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { DialogComponent } from '../../../../shared/components/dialog/dialog.component';
import { DividerComponent } from '../../../../shared/components/divider/divider.component';
import { InputComponent } from '../../../../shared/components/input/input.component';
import { SnackbarComponent } from '../../../../shared/components/snackbar/snackbar.component';
import { Color } from '../../../../shared/enums/color.enum';
import { CanLeaveGame } from '../../../../shared/guards/leave-game.guard';
import { MinRpsCardComponent } from '../../components/minrps-card/minrps-card.component';
import { MinRpsMoveComponent } from '../../components/minrps-move/minrps-move.component';
import { MinRpsResultHistoryComponent } from '../../components/minrps-result-history/minrps-result-history.component';
import { MinRpsMultiplayerConnectionState } from '../../models/enums/minrps-multiplayer-connection-state.enum';
import { MinRpsMultiplayerViewModel } from '../../models/viewmodels/minrps-multiplayer.viewmodel';
import { MinRpsMultiplayerService } from '../../services/minrps-multiplayer.service';

@Component({
  selector: 'minrps-multiplayer',
  templateUrl: './minrps-multiplayer.component.html',
  styleUrls: ['./minrps-multiplayer.component.scss'],
  host: { class: 'block h-full' },
  imports: [
    ButtonComponent,
    DividerComponent,
    MinRpsMoveComponent,
    MinRpsResultHistoryComponent,
    MinRpsCardComponent,
    DialogComponent,
    InputComponent,
    ReactiveFormsModule,
    SnackbarComponent,
  ],
})
export class MinRpsMultiplayerComponent implements OnInit, OnDestroy, CanLeaveGame {
  public readonly Color: typeof Color = Color;
  public readonly MinRpsMultiplayerConnectionState: typeof MinRpsMultiplayerConnectionState =
    MinRpsMultiplayerConnectionState;
  public readonly MinRpsMove: typeof MinRpsMove = MinRpsMove;
  public readonly MinRpsResult: typeof MinRpsResult = MinRpsResult;
  public readonly SELECTABLE_MOVES: MinRpsMove[] = [MinRpsMove.Rock, MinRpsMove.Paper, MinRpsMove.Scissors];
  public shareNotificationMessage: string = 'Link kopiert';

  public game: Signal<MinRpsMultiplayerViewModel> = inject(MinRpsMultiplayerService).game;
  public connectionState: Signal<MinRpsMultiplayerConnectionState> = inject(MinRpsMultiplayerService).connectionState;
  public connectionError: Signal<string | null> = inject(MinRpsMultiplayerService).connectionError;
  public isLeaveDialogOpen: WritableSignal<boolean> = signal(false);
  public isSeatDialogOpen: WritableSignal<boolean> = signal(false);
  public isShareSnackbarOpen: WritableSignal<boolean> = signal(false);
  public seatFormGroup: FormGroup = new FormGroup({});
  public selectedMove: WritableSignal<MinRpsMove> = signal(MinRpsMove.None);
  public selectedSeat: WritableSignal<0 | 1 | 2> = signal(0);
  public submitText: Signal<string> = computed(() => {
    switch (this.selectedMove()) {
      case MinRpsMove.None:
        return 'Wähle einen Zug';
      case MinRpsMove.Rock:
        return 'Spiele Stein!';
      case MinRpsMove.Paper:
        return 'Spiele Papier!';
      case MinRpsMove.Scissors:
        return 'Spiele Schere!';
      default:
        return '';
    }
  });

  private leaveConfirmationResolver: ((value: boolean) => void) | null = null;
  private readonly logger: LoggerService = new LoggerService(MinRpsMultiplayerComponent.name);

  constructor(
    private readonly activatedRoute: ActivatedRoute,
    private readonly formBuilder: FormBuilder,
    private readonly multiplayerService: MinRpsMultiplayerService,
    public readonly routingService: RoutingService,
  ) {}

  public get seatName(): FormControl {
    return this.seatFormGroup.get('name') as FormControl<string>;
  }

  public ngOnInit() {
    this.setGameId();
    this.seatFormGroup = this.createSeatFormGroup();
    void this.multiplayerService.joinGame();
  }

  public ngOnDestroy(): void {
    this.multiplayerService.disconnect();
    this.leaveConfirmationResolver?.(false);
    this.leaveConfirmationResolver = null;
  }

  public canDeactivate(): Promise<boolean> {
    if (this.connectionState() !== MinRpsMultiplayerConnectionState.Joined) {
      return Promise.resolve(true);
    }
    this.leaveConfirmationResolver?.(false);
    this.closeSeatDialog();
    this.isLeaveDialogOpen.set(true);
    return new Promise<boolean>((resolve) => {
      this.leaveConfirmationResolver = resolve;
    });
  }

  public cancelLeave(): void {
    this.isLeaveDialogOpen.set(false);
    this.leaveConfirmationResolver?.(false);
    this.leaveConfirmationResolver = null;
  }

  public closeSeatDialog(): void {
    this.isSeatDialogOpen.set(false);
  }

  public closeShareSnackbar(): void {
    this.isShareSnackbarOpen.set(false);
  }

  public confirmLeave(): void {
    this.isLeaveDialogOpen.set(false);
    this.leaveConfirmationResolver?.(true);
    this.leaveConfirmationResolver = null;
  }

  public openSeatDialog(seat: 1 | 2): void {
    if (seat === 1 && !this.game().canTakeHeroSeat) {
      return;
    }
    if (seat === 2 && !this.game().canTakeVillainSeat) {
      return;
    }
    this.seatFormGroup = this.createSeatFormGroup();
    this.selectedSeat.set(seat);
    this.isSeatDialogOpen.set(true);
  }

  public playGame(): void {
    if (this.game().isObserver) {
      return;
    }
    this.multiplayerService.playGame(this.selectedMove());
  }

  public seatGame(): void {
    if (this.seatFormGroup.invalid || this.selectedSeat() === 0) {
      return;
    }
    const playerName: string = this.seatName.value.trim();
    if (!playerName) {
      return;
    }
    this.multiplayerService.seatGame(playerName, this.selectedSeat() as 1 | 2);
    this.selectedSeat.set(0);
    this.isSeatDialogOpen.set(false);
  }

  public selectMove(move: MinRpsMove): void {
    if (this.game().isObserver || this.game().heroHasSelectedMove) {
      return;
    }
    this.selectedMove.set(move);
  }

  public async shareGameUrl(): Promise<void> {
    try {
      await navigator.clipboard.writeText(globalThis.location.href);
      this.shareNotificationMessage = 'Link kopiert';
    } catch (error: unknown) {
      this.logger.error(
        `Unable to copy the minRPS game link: ${error instanceof Error ? error.message : String(error)}`,
      );
      this.shareNotificationMessage = 'Link konnte nicht kopiert werden';
    }
    this.isShareSnackbarOpen.set(true);
  }

  public retryJoin(): void {
    void this.multiplayerService.joinGame();
  }

  public returnToOverview(): void {
    this.routingService.navigateToMinRpsOverview();
  }

  private createSeatFormGroup(): FormGroup {
    return this.formBuilder.group({
      name: ['', [Validators.maxLength(16), Validators.required]],
    });
  }

  private setGameId(): void {
    const gameId: string = this.activatedRoute.snapshot.paramMap.get('id') as string;
    this.multiplayerService.setGameId(gameId);
  }
}
