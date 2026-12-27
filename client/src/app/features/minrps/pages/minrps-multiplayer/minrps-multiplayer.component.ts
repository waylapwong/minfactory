import {
  Component,
  HostListener,
  OnDestroy,
  OnInit,
  Signal,
  WritableSignal,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MinRpsMove, MinRpsResult } from '../../../../core/generated';
import { LoggerService } from '../../../../core/logging/services/logger.service';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { DialogComponent } from '../../../../shared/components/dialog/dialog.component';
import { DividerComponent } from '../../../../shared/components/divider/divider.component';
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
  public mutationPending: Signal<boolean> = inject(MinRpsMultiplayerService).mutationPending;
  public syncRequired: Signal<boolean> = inject(MinRpsMultiplayerService).syncRequired;
  public syncPending: Signal<boolean> = inject(MinRpsMultiplayerService).syncPending;
  public commandError: Signal<string | null> = inject(MinRpsMultiplayerService).commandError;
  public isLeaveDialogOpen: WritableSignal<boolean> = signal(false);
  public isReleaseSeatDialogOpen: WritableSignal<boolean> = signal(false);
  public isSnackbarOpen: WritableSignal<boolean> = signal(false);
  public snackbarMessage: WritableSignal<string> = signal('');
  public selectedMove: Signal<MinRpsMove> = inject(MinRpsMultiplayerService).selectedMove;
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
  private wasJoined: boolean = false;
  private readonly logger: LoggerService = new LoggerService(MinRpsMultiplayerComponent.name);
  private readonly disconnectNavigationEffect = effect(() => {
    const state: MinRpsMultiplayerConnectionState = this.connectionState();
    if (state === MinRpsMultiplayerConnectionState.Joined) {
      this.wasJoined = true;
      return;
    }
    if (this.wasJoined && state === MinRpsMultiplayerConnectionState.JoinError) {
      this.wasJoined = false;
      this.isLeaveDialogOpen.set(false);
      this.isReleaseSeatDialogOpen.set(false);
      this.leaveConfirmationResolver?.(false);
      this.leaveConfirmationResolver = null;
      this.multiplayerService.disconnect();
      this.routingService.navigateToMinRpsOverview('Die Verbindung zum Spiel wurde unterbrochen.');
    }
  });
  private readonly participantChangeEffect = effect(() => {
    const change = this.multiplayerService.participantChange();
    if (change === null) {
      return;
    }
    this.snackbarMessage.set(
      change.type === 'player-joined' ? 'Ein Mitspieler ist beigetreten.' : 'Ein Mitspieler hat das Spiel verlassen.',
    );
    this.isSnackbarOpen.set(true);
  });

  constructor(
    private readonly activatedRoute: ActivatedRoute,
    private readonly multiplayerService: MinRpsMultiplayerService,
    public readonly routingService: RoutingService,
  ) {}

  public ngOnInit() {
    this.setGameId();
    void this.multiplayerService.joinGame();
  }

  public ngOnDestroy(): void {
    this.multiplayerService.disconnect();
    this.leaveConfirmationResolver?.(false);
    this.leaveConfirmationResolver = null;
  }

  @HostListener('window:beforeunload', ['$event'])
  public warnBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.connectionState() === MinRpsMultiplayerConnectionState.Joined) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  public canDeactivate(): Promise<boolean> {
    if (this.connectionState() !== MinRpsMultiplayerConnectionState.Joined) {
      return Promise.resolve(true);
    }
    this.leaveConfirmationResolver?.(false);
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

  public closeSnackbar(): void {
    this.isSnackbarOpen.set(false);
    this.snackbarMessage.set('');
  }

  public closeReleaseSeatDialog(): void {
    this.isReleaseSeatDialogOpen.set(false);
  }

  public confirmReleaseSeat(): void {
    this.isReleaseSeatDialogOpen.set(false);
    void this.multiplayerService.releaseSeat();
  }

  public confirmLeave(): void {
    this.isLeaveDialogOpen.set(false);
    this.leaveConfirmationResolver?.(true);
    this.leaveConfirmationResolver = null;
  }

  public seatGame(seat: 1 | 2): void {
    if (this.mutationPending() || this.syncRequired() || this.syncPending()) {
      return;
    }
    if (seat === 1 && !this.game().canTakeHeroSeat) {
      return;
    }
    if (seat === 2 && !this.game().canTakeVillainSeat) {
      return;
    }
    void this.multiplayerService.seatGame(seat);
  }

  public playGame(): void {
    if (this.game().isObserver || this.mutationPending() || this.syncRequired() || this.syncPending()) {
      return;
    }
    this.multiplayerService.playGame(this.selectedMove());
  }

  public selectMove(move: MinRpsMove): void {
    if (this.game().isObserver || this.game().heroHasSelectedMove) {
      return;
    }
    this.multiplayerService.selectMove(move);
  }

  public async shareGameUrl(): Promise<void> {
    try {
      await navigator.clipboard.writeText(globalThis.location.href);
      this.snackbarMessage.set('Link kopiert');
    } catch (error: unknown) {
      this.logger.error(
        `Unable to copy the minRPS game link: ${error instanceof Error ? error.message : String(error)}`,
      );
      this.snackbarMessage.set('Link konnte nicht kopiert werden');
    }
    this.isSnackbarOpen.set(true);
  }

  public retryJoin(): void {
    void this.multiplayerService.joinGame();
  }

  public returnToOverview(): void {
    this.routingService.navigateToMinRpsOverview();
  }

  public syncGame(): void {
    void this.multiplayerService.syncGame();
  }

  private setGameId(): void {
    const gameId: string = this.activatedRoute.snapshot.paramMap.get('id') as string;
    this.multiplayerService.setGameId(gameId);
  }
}
