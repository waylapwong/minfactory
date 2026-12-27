import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ROUTING_SERVICE_MOCK } from '../../../../core/routing/mocks/routing.service.mock';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { Color } from '../../../../shared/enums/color.enum';
import { MinRpsOverviewFilter } from '../../models/enums/minrps-overview-filter.enum';
import { MinRpsOverviewViewModel } from '../../models/viewmodels/minrps-overview.viewmodel';
import { MINRPS_GAME_SERVICE_MOCK } from '../../mocks/minrps-game.service.mock';
import { MinRpsCreateGameResult, MinRpsGameService } from '../../services/minrps-game.service';
import { MinRpsOverviewComponent } from './minrps-overview.component';

describe('MinRpsOverviewComponent', () => {
  let component: MinRpsOverviewComponent;
  let fixture: ComponentFixture<MinRpsOverviewComponent>;

  beforeEach(async () => {
    MINRPS_GAME_SERVICE_MOCK.reset();
    MINRPS_GAME_SERVICE_MOCK.reset.mockClear();
    MINRPS_GAME_SERVICE_MOCK.createGame.mockClear();
    MINRPS_GAME_SERVICE_MOCK.deleteGame.mockClear();
    MINRPS_GAME_SERVICE_MOCK.refreshGames.mockClear();
    MINRPS_GAME_SERVICE_MOCK.setSearchTerm.mockClear();
    MINRPS_GAME_SERVICE_MOCK.setFilter.mockClear();
    MINRPS_GAME_SERVICE_MOCK.invalidatePendingOverviewRequests.mockClear();
    ROUTING_SERVICE_MOCK.navigateToMinRpsMultiplayer.mockClear();
    globalThis.history.replaceState(null, '', globalThis.location.href);

    await TestBed.configureTestingModule({
      imports: [MinRpsOverviewComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: MinRpsGameService, useValue: MINRPS_GAME_SERVICE_MOCK },
        { provide: RoutingService, useValue: ROUTING_SERVICE_MOCK },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MinRpsOverviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows and consumes a navigation notice', () => {
    globalThis.history.replaceState(
      { minRpsNotice: 'Die Verbindung zum Spiel wurde unterbrochen.' },
      '',
      globalThis.location.href,
    );

    component.ngOnInit();

    expect(component.isNoticeOpen()).toBe(true);
    expect(component.noticeMessage()).toBe('Die Verbindung zum Spiel wurde unterbrochen.');
    expect(globalThis.history.state.minRpsNotice).toBeNull();
  });

  it('should have Color enum available', () => {
    expect(component.Color).toBe(Color);
  });

  it('should inject game service games signal', () => {
    expect(component.games).toBe(MINRPS_GAME_SERVICE_MOCK.filteredGames);
  });

  it('should invalidate pending overview requests when destroyed', () => {
    fixture.destroy();

    expect(MINRPS_GAME_SERVICE_MOCK.invalidatePendingOverviewRequests).toHaveBeenCalled();
  });

  describe('ngOnInit()', () => {
    it('should call refreshGames on init', () => {
      expect(MINRPS_GAME_SERVICE_MOCK.refreshGames).toHaveBeenCalled();
    });

    it('should preserve search and filter values in the root service', async () => {
      component.searchFilterModel.set({
        searchTerm: 'test',
        filter: MinRpsOverviewFilter.Full,
      });
      await fixture.whenStable();

      expect(MINRPS_GAME_SERVICE_MOCK.setSearchTerm).toHaveBeenCalledWith('test');
      expect(MINRPS_GAME_SERVICE_MOCK.setFilter).toHaveBeenCalledWith(MinRpsOverviewFilter.Full);
    });

    it('should update root state from user input bound through Signal Forms', async () => {
      const searchInput: HTMLInputElement = fixture.nativeElement.querySelector('#minrps-game-search');
      searchInput.value = 'test';
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));

      const filterSelect: HTMLSelectElement = fixture.nativeElement.querySelector('#minrps-game-filter');
      filterSelect.value = MinRpsOverviewFilter.Full;
      filterSelect.dispatchEvent(new Event('input', { bubbles: true }));
      filterSelect.dispatchEvent(new Event('change', { bubbles: true }));
      await fixture.whenStable();

      expect(component.searchFilterModel()).toEqual({
        searchTerm: 'test',
        filter: MinRpsOverviewFilter.Full,
      });
      expect(MINRPS_GAME_SERVICE_MOCK.setSearchTerm).toHaveBeenLastCalledWith('test');
      expect(MINRPS_GAME_SERVICE_MOCK.setFilter).toHaveBeenLastCalledWith(MinRpsOverviewFilter.Full);
    });

    it('should keep search and filter enabled while a REST operation is in progress', () => {
      MINRPS_GAME_SERVICE_MOCK.setIsRestOperationInProgress(true);
      fixture.detectChanges();

      const searchInput: HTMLInputElement = fixture.nativeElement.querySelector('#minrps-game-search');
      const filterSelect: HTMLSelectElement = fixture.nativeElement.querySelector('#minrps-game-filter');

      expect(searchInput.disabled).toBe(false);
      expect(filterSelect.disabled).toBe(false);
    });
  });

  describe('newGameName getter', () => {
    it('should return the name form control', () => {
      const control = component.newGameName;
      expect(control).toBeTruthy();
      expect(control.value).toBe('');
    });
  });

  describe('createGame()', () => {
    it('should create game and close dialog when form is valid', async () => {
      MINRPS_GAME_SERVICE_MOCK.createGame.mockResolvedValue({ kind: 'created', gameId: 'created-game-id' });
      component.newGameFormGroup.patchValue({ name: 'Test Game' });
      component.isNewGameDialogOpen.set(true);

      await component.createGame();

      expect(MINRPS_GAME_SERVICE_MOCK.createGame).toHaveBeenCalledWith('Test Game');
      expect(component.isNewGameDialogOpen()).toBe(false);
      expect(ROUTING_SERVICE_MOCK.navigateToMinRpsMultiplayer).toHaveBeenCalledExactlyOnceWith('created-game-id');
    });

    it('should keep the dialog open and show a name conflict when the server rejects the name', async () => {
      MINRPS_GAME_SERVICE_MOCK.createGame.mockResolvedValue({ kind: 'name-conflict' });
      component.newGameFormGroup.patchValue({ name: 'Existing Game' });
      component.isNewGameDialogOpen.set(true);

      await component.createGame();

      expect(component.isNewGameDialogOpen()).toBe(true);
      expect(component.isNameConflict()).toBe(true);
      expect(component.newGameName.value).toBe('Existing Game');
      expect(ROUTING_SERVICE_MOCK.navigateToMinRpsMultiplayer).not.toHaveBeenCalled();
    });

    it('should ignore a stale create result without navigating or reporting a name conflict', async () => {
      MINRPS_GAME_SERVICE_MOCK.createGame.mockResolvedValue({ kind: 'stale' });
      component.newGameFormGroup.patchValue({ name: 'Test Game' });
      component.isNewGameDialogOpen.set(true);

      await component.createGame();

      expect(component.isNewGameDialogOpen()).toBe(true);
      expect(component.newGameName.value).toBe('Test Game');
      expect(component.isNameConflict()).toBe(false);
      expect(ROUTING_SERVICE_MOCK.navigateToMinRpsMultiplayer).not.toHaveBeenCalled();
    });

    it('should not navigate when creation completes after the overview is destroyed', async () => {
      let resolveCreate!: (result: MinRpsCreateGameResult) => void;
      MINRPS_GAME_SERVICE_MOCK.createGame.mockReturnValueOnce(
        new Promise<MinRpsCreateGameResult>((resolve) => {
          resolveCreate = resolve;
        }),
      );
      component.newGameFormGroup.patchValue({ name: 'Test Game' });

      const createPromise: Promise<void> = component.createGame();
      fixture.destroy();
      resolveCreate({ kind: 'created', gameId: 'created-game-id' });
      await createPromise;

      expect(ROUTING_SERVICE_MOCK.navigateToMinRpsMultiplayer).not.toHaveBeenCalled();
    });

    it('should retain the name after an unconfirmed create outcome', async () => {
      MINRPS_GAME_SERVICE_MOCK.createGame.mockRejectedValue(new Error('Request failed'));
      MINRPS_GAME_SERVICE_MOCK.setMutationError(
        'Die Erstellung konnte nicht bestätigt werden. Aktualisiere die Übersicht manuell.',
      );
      component.newGameFormGroup.patchValue({ name: 'Test Game' });
      component.isNewGameDialogOpen.set(true);

      await component.createGame();

      expect(component.isNewGameDialogOpen()).toBe(true);
      expect(component.newGameName.value).toBe('Test Game');
      expect(ROUTING_SERVICE_MOCK.navigateToMinRpsMultiplayer).not.toHaveBeenCalled();
    });

    it('should trim leading and trailing whitespace when creating the game', async () => {
      MINRPS_GAME_SERVICE_MOCK.createGame.mockResolvedValue(true);
      component.newGameFormGroup.patchValue({ name: '  Test Game  ' });

      await component.createGame();

      expect(component.newGameName.value).toBe('Test Game');
      expect(MINRPS_GAME_SERVICE_MOCK.createGame).toHaveBeenCalledWith('Test Game');
    });

    it('should reject a name that is too short after trimming', async () => {
      component.newGameFormGroup.patchValue({ name: '  ' });

      await component.createGame();

      expect(component.newGameName.value).toBe('');
      expect(MINRPS_GAME_SERVICE_MOCK.createGame).not.toHaveBeenCalled();
    });

    it('should not create game when form is invalid', async () => {
      component.newGameFormGroup.patchValue({ name: '' });
      component.isNewGameDialogOpen.set(true);

      await component.createGame();

      expect(MINRPS_GAME_SERVICE_MOCK.createGame).not.toHaveBeenCalled();
      expect(component.isNewGameDialogOpen()).toBe(true);
    });

    it('should not create game when name is too short', async () => {
      component.newGameFormGroup.patchValue({ name: 'A' });

      await component.createGame();

      expect(MINRPS_GAME_SERVICE_MOCK.createGame).not.toHaveBeenCalled();
    });

    it('should not create game when name exceeds maximum length', async () => {
      component.newGameFormGroup.patchValue({ name: 'A'.repeat(65) });

      await component.createGame();

      expect(MINRPS_GAME_SERVICE_MOCK.createGame).not.toHaveBeenCalled();
    });
  });

  describe('openDeleteDialog()', () => {
    it('should stop event propagation and open delete dialog', () => {
      const mockEvent = new MouseEvent('click');
      const stopPropagationSpy = vi.spyOn(mockEvent, 'stopPropagation');

      component.openDeleteDialog('test-id', mockEvent);

      expect(stopPropagationSpy).toHaveBeenCalled();
      expect(component.isDeleteDialogOpen()).toBe(true);
    });

    describe('delete action visibility', () => {
      it('shows the delete action only for games that were last loaded as empty', () => {
        MINRPS_GAME_SERVICE_MOCK.setGames([
          Object.assign(new MinRpsOverviewViewModel(), {
            id: 'empty-game',
            name: 'Empty game',
            playerCount: 0,
            observerCount: 0,
            createdAt: new Date(),
          }),
          Object.assign(new MinRpsOverviewViewModel(), {
            id: 'occupied-game',
            name: 'Occupied game',
            playerCount: 1,
            observerCount: 0,
            createdAt: new Date(),
          }),
          Object.assign(new MinRpsOverviewViewModel(), {
            id: 'observed-game',
            name: 'Observed game',
            playerCount: 0,
            observerCount: 1,
            createdAt: new Date(),
          }),
        ]);
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelectorAll('img[alt="Spiel löschen"]')).toHaveLength(1);
      });
    });
  });

  describe('confirmDeleteGame()', () => {
    it('should call deleteGame service and close dialog', async () => {
      MINRPS_GAME_SERVICE_MOCK.deleteGame.mockResolvedValue(undefined);
      component.openDeleteDialog('test-id', new MouseEvent('click'));

      await component.confirmDeleteGame();

      expect(MINRPS_GAME_SERVICE_MOCK.deleteGame).toHaveBeenCalledWith('test-id');
      expect(component.isDeleteDialogOpen()).toBe(false);
    });

    it('should close dialog without calling service when no game id is set', async () => {
      await component.confirmDeleteGame();

      expect(MINRPS_GAME_SERVICE_MOCK.deleteGame).not.toHaveBeenCalled();
      expect(component.isDeleteDialogOpen()).toBe(false);
    });
  });

  describe('cancelDeleteGame()', () => {
    it('should close delete dialog without deleting', () => {
      component.openDeleteDialog('test-id', new MouseEvent('click'));

      component.cancelDeleteGame();

      expect(MINRPS_GAME_SERVICE_MOCK.deleteGame).not.toHaveBeenCalled();
      expect(component.isDeleteDialogOpen()).toBe(false);
    });
  });

  describe('navigateToMultiplayerPage()', () => {
    it('should navigate to multiplayer page with game id', () => {
      component.navigateToMultiplayerPage('test-game-id');

      expect(ROUTING_SERVICE_MOCK.navigateToMinRpsMultiplayer).toHaveBeenCalledWith('test-game-id');
    });
  });

  describe('openNewGameDialog()', () => {
    it('should reset form group and open dialog', () => {
      component.newGameFormGroup.patchValue({ name: 'Old Name' });
      component.isNewGameDialogOpen.set(false);

      component.openNewGameDialog();

      expect(component.newGameFormGroup.value.name).toBe('');
      expect(component.isNewGameDialogOpen()).toBe(true);
    });
  });

  describe('clearSearchAndFilter()', () => {
    it('should clear search and restore the unfiltered view', async () => {
      component.searchFilterModel.set({
        searchTerm: 'test',
        filter: MinRpsOverviewFilter.Full,
      });
      await fixture.whenStable();

      component.clearSearchAndFilter();
      await fixture.whenStable();

      expect(component.searchFilterModel()).toEqual({
        searchTerm: '',
        filter: MinRpsOverviewFilter.All,
      });
      expect(MINRPS_GAME_SERVICE_MOCK.setSearchTerm).toHaveBeenLastCalledWith('');
      expect(MINRPS_GAME_SERVICE_MOCK.setFilter).toHaveBeenLastCalledWith(MinRpsOverviewFilter.All);
    });
  });

  describe('form validation', () => {
    it('should require name field', () => {
      const control = component.newGameName;
      control.setValue('');
      expect(control.hasError('required')).toBe(true);
    });

    it('should enforce minimum length of 2', () => {
      const control = component.newGameName;
      control.setValue('A');
      expect(control.hasError('minlength')).toBe(true);
    });

    it('should enforce maximum length of 64', () => {
      const control = component.newGameName;
      control.setValue('A'.repeat(64));
      expect(control.hasError('maxlength')).toBe(false);
      control.setValue('A'.repeat(65));
      expect(control.hasError('maxlength')).toBe(true);
    });

    it('should allow characters without additional name restrictions', () => {
      const control = component.newGameName;
      control.setValue('  \t');
      expect(control.valid).toBe(true);
    });

    it('should be valid with proper length', () => {
      const control = component.newGameName;
      control.setValue('Valid Name');
      expect(control.valid).toBe(true);
    });
  });
});
