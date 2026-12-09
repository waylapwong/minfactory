import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnDestroy, OnInit, Signal, WritableSignal, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { ButtonComponent } from '../../../../shared/components/button/button.component';
import { CardButtonComponent } from '../../../../shared/components/card-button/card-button.component';
import { DialogComponent } from '../../../../shared/components/dialog/dialog.component';
import { H1Component } from '../../../../shared/components/h1/h1.component';
import { H2Component } from '../../../../shared/components/h2/h2.component';
import { InputComponent } from '../../../../shared/components/input/input.component';
import { Color } from '../../../../shared/enums/color.enum';
import { MinRpsOverviewFilter } from '../../models/enums/minrps-overview-filter.enum';
import { MinRpsOverviewViewModel } from '../../models/viewmodels/minrps-overview.viewmodel';
import { MinRpsGameService } from '../../services/minrps-game.service';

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
    ReactiveFormsModule,
    DatePipe,
  ],
})
export class MinRpsOverviewComponent implements OnInit, OnDestroy {
  public readonly Color = Color;
  public readonly MinRpsOverviewFilter = MinRpsOverviewFilter;

  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  private readonly gameService: MinRpsGameService = inject(MinRpsGameService);

  public readonly games: Signal<MinRpsOverviewViewModel[]> = this.gameService.filteredGames;
  public readonly allGames: Signal<MinRpsOverviewViewModel[]> = this.gameService.games;
  public readonly isLoading: Signal<boolean> = this.gameService.isLoading;
  public readonly hasLoadError: Signal<boolean> = this.gameService.hasLoadError;
  public readonly isRestOperationInProgress: Signal<boolean> = this.gameService.isRestOperationInProgress;
  public readonly canMutate: Signal<boolean> = this.gameService.canMutate;
  public readonly mutationError: Signal<string | null> = this.gameService.mutationError;
  public readonly searchControl: FormControl<string> = new FormControl<string>(this.gameService.searchTerm(), {
    nonNullable: true,
  });
  public readonly filterControl: FormControl<MinRpsOverviewFilter> = new FormControl<MinRpsOverviewFilter>(
    this.gameService.filter(),
    { nonNullable: true },
  );
  public isDeleteDialogOpen: WritableSignal<boolean> = signal(false);
  public isNewGameDialogOpen: WritableSignal<boolean> = signal(false);
  public isNameConflict: WritableSignal<boolean> = signal(false);
  public newGameFormGroup: FormGroup<{ name: FormControl<string> }> = this.createFormGroup();

  private gameIdToDelete: string | null = null;
  private keepNewGameName: boolean = false;

  constructor(public readonly routingService: RoutingService) {}

  public get newGameName(): FormControl<string> {
    return this.newGameFormGroup.controls.name;
  }

  public ngOnInit(): void {
    this.searchControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value: string) => {
      this.gameService.setSearchTerm(value);
    });
    this.filterControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value: MinRpsOverviewFilter) => {
        this.gameService.setFilter(value);
      });
    void this.gameService.refreshGames();
  }

  public ngOnDestroy(): void {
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
        const created: boolean = await this.gameService.createGame(this.newGameName.value);
        if (created) {
          this.keepNewGameName = false;
          this.isNewGameDialogOpen.set(false);
        } else {
          this.isNameConflict.set(true);
        }
      } catch (error: unknown) {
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
    this.searchControl.setValue('', { emitEvent: false });
    this.filterControl.setValue(MinRpsOverviewFilter.All, { emitEvent: false });
    this.gameService.setSearchTerm('');
    this.gameService.setFilter(MinRpsOverviewFilter.All);
  }

  public clearNameConflict(): void {
    this.isNameConflict.set(false);
  }

  private createFormGroup(): FormGroup<{ name: FormControl<string> }> {
    return new FormGroup({
      name: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(2), Validators.maxLength(64)],
      }),
    });
  }
}
