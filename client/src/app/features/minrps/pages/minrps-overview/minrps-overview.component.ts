import { DatePipe } from '@angular/common';
import { Component, OnDestroy, OnInit, Signal, WritableSignal, effect, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { CardButtonComponent } from '../../../../shared/components/card-button/card-button.component';
import { DialogComponent } from '../../../../shared/components/dialog/dialog.component';
import { H1Component } from '../../../../shared/components/h1/h1.component';
import { H2Component } from '../../../../shared/components/h2/h2.component';
import { InputComponent } from '../../../../shared/components/input/input.component';
import { SnackbarComponent } from '../../../../shared/components/snackbar/snackbar.component';
import { Color } from '../../../../shared/enums/color.enum';
import { MinRpsOverviewFilter } from '../../models/enums/minrps-overview-filter.enum';
import { MinRpsOverviewViewModel } from '../../models/viewmodels/minrps-overview.viewmodel';
import { MinRpsCreateGameResult, MinRpsGameService } from '../../services/minrps-game.service';

@Component({
  selector: 'min-minrps-overview',
  templateUrl: './minrps-overview.component.html',
  styleUrls: ['./minrps-overview.component.scss'],
  imports: [
    CardButtonComponent,
    H2Component,
    H1Component,
    ButtonComponent,
    DialogComponent,
    InputComponent,
    SnackbarComponent,
    FormField,
    ReactiveFormsModule,
    DatePipe,
  ],
})
export class MinRpsOverviewComponent implements OnInit, OnDestroy {
  public readonly Color = Color;
  public readonly MinRpsOverviewFilter = MinRpsOverviewFilter;

  private readonly gameService: MinRpsGameService = inject(MinRpsGameService);

  public readonly games: Signal<MinRpsOverviewViewModel[]> = this.gameService.filteredGames;
  public readonly allGames: Signal<MinRpsOverviewViewModel[]> = this.gameService.games;
  public readonly isLoading: Signal<boolean> = this.gameService.isLoading;
  public readonly hasLoadError: Signal<boolean> = this.gameService.hasLoadError;
  public readonly isRestOperationInProgress: Signal<boolean> = this.gameService.isRestOperationInProgress;
  public readonly canMutate: Signal<boolean> = this.gameService.canMutate;
  public readonly mutationError: Signal<string | null> = this.gameService.mutationError;
  public readonly searchFilterModel = signal({
    searchTerm: this.gameService.searchTerm(),
    filter: this.gameService.filter(),
  });
  public readonly searchFilterForm = form(this.searchFilterModel);
  public isDeleteDialogOpen: WritableSignal<boolean> = signal(false);
  public isNewGameDialogOpen: WritableSignal<boolean> = signal(false);
  public isNameConflict: WritableSignal<boolean> = signal(false);
  public readonly isNoticeOpen: WritableSignal<boolean> = signal(false);
  public readonly noticeMessage: WritableSignal<string> = signal('');
  public newGameFormGroup: FormGroup<{ name: FormControl<string> }> = this.createFormGroup();

  private gameIdToDelete: string | null = null;
  private keepNewGameName: boolean = false;
  private isDestroyed: boolean = false;

  constructor(public readonly routingService: RoutingService) {
    effect(() => {
      const { searchTerm, filter } = this.searchFilterModel();
      this.gameService.setSearchTerm(searchTerm);
      this.gameService.setFilter(filter);
    });
  }

  public get newGameName(): FormControl<string> {
    return this.newGameFormGroup.controls.name;
  }

  public ngOnInit(): void {
    this.readNavigationNotice();
    void this.gameService.refreshGames();
  }

  public ngOnDestroy(): void {
    this.isDestroyed = true;
    this.gameService.invalidatePendingOverviewRequests();
  }

  public cancelDeleteGame(): void {
    this.isDeleteDialogOpen.set(false);
    this.gameIdToDelete = null;
  }

  public async confirmDeleteGame(): Promise<void> {
    try {
      if (this.gameIdToDelete) {
        await this.gameService.deleteGame(this.gameIdToDelete);
      }
    } catch (error: unknown) {
      if (this.gameService.mutationError() === null) {
        throw error;
      }
    } finally {
      this.isDeleteDialogOpen.set(false);
      this.gameIdToDelete = null;
    }
  }

  public async createGame(): Promise<void> {
    this.newGameName.setValue(this.newGameName.value.trim());
    if (this.newGameFormGroup.valid) {
      this.isNameConflict.set(false);
      try {
        const result: MinRpsCreateGameResult = await this.gameService.createGame(this.newGameName.value);
        if (this.isDestroyed) {
          return;
        }
        switch (result.kind) {
          case 'created':
            this.keepNewGameName = false;
            this.isNewGameDialogOpen.set(false);
            this.navigateToMultiplayerPage(result.gameId);
            break;
          case 'name-conflict':
            this.isNameConflict.set(true);
            break;
          case 'stale':
            break;
        }
      } catch (error: unknown) {
        if (this.isDestroyed) {
          return;
        }
        if (this.gameService.mutationError() === null) {
          throw error;
        }
        this.keepNewGameName = true;
      }
    }
  }

  public async refreshGames(): Promise<void> {
    await this.gameService.refreshGames();
  }

  public navigateToMultiplayerPage(id: string): void {
    this.routingService.navigateToMinRpsMultiplayer(id);
  }

  public openDeleteDialog(id: string, event: MouseEvent): void {
    if (!this.canMutate()) {
      return;
    }
    event.stopPropagation();
    this.gameIdToDelete = id;
    this.isDeleteDialogOpen.set(true);
  }

  public openNewGameDialog(): void {
    if (!this.canMutate()) {
      return;
    }
    if (!this.keepNewGameName) {
      this.newGameFormGroup = this.createFormGroup();
    }
    this.isNameConflict.set(false);
    this.isNewGameDialogOpen.set(true);
  }

  public clearSearchAndFilter(): void {
    this.searchFilterModel.set({
      searchTerm: '',
      filter: MinRpsOverviewFilter.All,
    });
  }

  public clearNameConflict(): void {
    this.isNameConflict.set(false);
  }

  public closeNotice(): void {
    this.isNoticeOpen.set(false);
    this.noticeMessage.set('');
  }

  private createFormGroup(): FormGroup<{ name: FormControl<string> }> {
    return new FormGroup({
      name: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(2), Validators.maxLength(64)],
      }),
    });
  }

  private readNavigationNotice(): void {
    const navigationState: unknown = globalThis.history.state;
    if (
      typeof navigationState !== 'object' ||
      navigationState === null ||
      !('minRpsNotice' in navigationState) ||
      typeof navigationState['minRpsNotice'] !== 'string'
    ) {
      return;
    }

    this.noticeMessage.set(navigationState['minRpsNotice']);
    this.isNoticeOpen.set(true);
    globalThis.history.replaceState({ ...navigationState, minRpsNotice: null }, '', globalThis.location.href);
  }
}
