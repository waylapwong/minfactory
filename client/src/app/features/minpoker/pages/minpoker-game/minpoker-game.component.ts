import { DecimalPipe } from '@angular/common';
import { Component, OnDestroy, OnInit, Signal, WritableSignal, computed, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { LoggerService } from '../../../../core/logging/services/logger.service';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { DialogComponent } from '../../../../shared/components/dialog/dialog.component';
import { H2Component } from '../../../../shared/components/h2/h2.component';
import { InputComponent } from '../../../../shared/components/input/input.component';
import { Color } from '../../../../shared/enums/color.enum';
import { CanLeaveGame } from '../../../../shared/guards/leave-game.guard';
import { MinFactoryNameValidator } from '../../../../shared/validators/minfactory-name.validator';
import { MinPokerGameStatus } from '../../models/enums/minpoker-game-status.enum';
import { MinPokerGameSeatVm } from '../../models/viewmodels/minpoker-game.vm';
import { MinPokerMultiplayerService } from '../../services/minpoker-multiplayer.service';

@Component({
  selector: 'minpoker-game',
  templateUrl: './minpoker-game.component.html',
  styleUrls: ['./minpoker-game.component.scss'],
  host: { class: 'block h-full w-full' },
  imports: [ButtonComponent, DecimalPipe, DialogComponent, H2Component, InputComponent, ReactiveFormsModule],
})
export class MinPokerGameComponent implements OnInit, OnDestroy, CanLeaveGame {
  public readonly Color: typeof Color = Color;
  public readonly MinPokerGameStatus: typeof MinPokerGameStatus = MinPokerGameStatus;
  private readonly logger: LoggerService = new LoggerService(MinPokerGameComponent.name);

  public readonly isObserver: Signal<boolean> = computed(() => this.multiplayerService.game().isObserver);
  public readonly gameStatus: Signal<MinPokerGameStatus> = computed(() => this.multiplayerService.game().status);
  public readonly gameName: Signal<string> = computed(
    () => this.multiplayerService.game().gameName || 'Partie wird geladen …',
  );
  public readonly errorMessage: Signal<string>;
  public readonly opponents: Signal<(MinPokerGameSeatVm | null)[]> = computed(() => {
    const seats: (MinPokerGameSeatVm | null)[] = this.multiplayerService.game().seats;
    return Array.from({ length: 6 }, (_: unknown, seatIndex: number) => seats[seatIndex] ?? null);
  });

  public isLeaveDialogOpen: WritableSignal<boolean> = signal(false);
  public isSeatDialogOpen: WritableSignal<boolean> = signal(false);
  public seatFormGroup: FormGroup = new FormGroup({});
  public selectedSeatIndex: WritableSignal<number> = signal(-1);

  private leaveConfirmationResolver: ((value: boolean) => void) | null = null;

  constructor(
    private readonly activatedRoute: ActivatedRoute,
    private readonly formBuilder: FormBuilder,
    private readonly multiplayerService: MinPokerMultiplayerService,
    public readonly routingService: RoutingService,
  ) {
    this.errorMessage = this.multiplayerService.errorMessage;
    this.seatFormGroup = this.createSeatFormGroup();
  }

  public get seatName(): FormControl {
    this.logger.debug(`START seatName()`);
    try {
      return this.seatFormGroup.get('name') as FormControl<string>;
    } finally {
      this.logger.debug(`END seatName(...)`);
    }
  }

  public ngOnInit(): void {
    this.logger.debug(`START ngOnInit()`);
    const id: string = this.activatedRoute.snapshot.paramMap.get('id') ?? '';
    this.multiplayerService.setGameId(id);
    void this.multiplayerService.connect();
    this.logger.debug(`END ngOnInit(...)`);
  }

  public ngOnDestroy(): void {
    this.logger.debug(`START ngOnDestroy()`);
    if (!this.errorMessage()) {
      this.multiplayerService.leaveGame();
    }
    this.multiplayerService.disconnect();
    this.leaveConfirmationResolver?.(false);
    this.leaveConfirmationResolver = null;
    this.logger.debug(`END ngOnDestroy(...)`);
  }

  public canDeactivate(): Promise<boolean> {
    this.logger.debug(`START canDeactivate()`);
    if (this.errorMessage()) {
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

  public confirmLeave(): void {
    this.logger.debug(`START confirmLeave()`);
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
    this.seatFormGroup = this.createSeatFormGroup();
    this.selectedSeatIndex.set(seatIndex);
    this.isSeatDialogOpen.set(true);
    this.logger.debug(`END openSeatDialog(...)`);
  }

  public seatGame(): void {
    this.logger.debug(`START seatGame()`);
    if (this.seatFormGroup.invalid || this.selectedSeatIndex() === -1) {
      this.logger.debug(`END seatGame(...)`);
      return;
    }
    const playerName: string = this.seatName.value.trim();
    if (!playerName) {
      this.logger.debug(`END seatGame(...)`);
      return;
    }
    this.multiplayerService.seatGame(playerName, this.selectedSeatIndex());
    this.closeSeatDialog();
    this.logger.debug(`END seatGame(...)`);
  }

  public shareGameUrl(): void {
    this.logger.debug(`START shareGameUrl()`);
    void navigator.clipboard.writeText(globalThis.location.href);
    this.logger.debug(`END shareGameUrl(...)`);
  }

  private createSeatFormGroup(): FormGroup {
    this.logger.debug(`START createSeatFormGroup()`);
    try {
      return this.formBuilder.group({
        name: ['', [MinFactoryNameValidator.validator]],
      });
    } finally {
      this.logger.debug(`END createSeatFormGroup(...)`);
    }
  }
}
