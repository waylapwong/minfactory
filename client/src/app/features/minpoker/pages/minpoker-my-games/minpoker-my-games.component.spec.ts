import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ROUTING_SERVICE_MOCK } from '../../../../core/routing/mocks/routing.service.mock';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { Color } from '../../../../shared/enums/color.enum';
import { MINPOKER_GAME_SERVICE_MOCK } from '../../mocks/minpoker-game.service.mock';
import { MinPokerGameService } from '../../services/minpoker-game.service';
import { MinPokerMyGamesComponent } from './minpoker-my-games.component';

describe('MinPokerMyGamesComponent', () => {
  let component: MinPokerMyGamesComponent;
  let fixture: ComponentFixture<MinPokerMyGamesComponent>;
  let resolveLoadGames: (() => void) | null;

  beforeEach(async () => {
    MINPOKER_GAME_SERVICE_MOCK.loadMyGames.mockClear();
    MINPOKER_GAME_SERVICE_MOCK.createGame.mockClear();
    MINPOKER_GAME_SERVICE_MOCK.createGame.mockResolvedValue(undefined);
    resolveLoadGames = null;
    MINPOKER_GAME_SERVICE_MOCK.loadMyGames.mockImplementation(
      () =>
        new Promise<void>((resolve: () => void) => {
          resolveLoadGames = resolve;
        }),
    );

    await TestBed.configureTestingModule({
      imports: [MinPokerMyGamesComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: MinPokerGameService, useValue: MINPOKER_GAME_SERVICE_MOCK },
        { provide: RoutingService, useValue: ROUTING_SERVICE_MOCK },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MinPokerMyGamesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have Color enum available', () => {
    expect(component.Color).toBe(Color);
  });

  it('should inject game service games signal', () => {
    expect(component.viewModel).toBe(MINPOKER_GAME_SERVICE_MOCK.myGamesVm);
  });

  it('should call reloadGames on init', () => {
    expect(MINPOKER_GAME_SERVICE_MOCK.loadMyGames).toHaveBeenCalled();
  });

  it('should expose loading state while games are loading', () => {
    expect(component.isLoading()).toBe(true);
  });

  it('should disable loading state after games loaded', async () => {
    resolveLoadGames?.();

    await fixture.whenStable();

    expect(component.isLoading()).toBe(false);
  });

  it('should expose error state when games loading fails', async () => {
    resolveLoadGames?.();
    await fixture.whenStable();

    MINPOKER_GAME_SERVICE_MOCK.loadMyGames.mockRejectedValue(new Error('Server down'));

    component.loadGames();
    await fixture.whenStable();

    expect(component.isLoading()).toBe(false);
    expect(component.isError()).toBe(true);
    expect(component.errorMessage()).toBe('Server down');
  });

  describe('new game dialog and creation', () => {
    it('should open new game dialog and create a game when form valid', async () => {
      component.openNewGameDialog();
      fixture.detectChanges();

      expect(component.isNewGameDialogOpen()).toBe(true);

      component.newGameName.setValue('  Ab  ');
      expect(component.newGameFormGroup.valid).toBe(true);

      await component.createGame();

      expect(MINPOKER_GAME_SERVICE_MOCK.createGame).toHaveBeenCalledWith('Ab');
      expect(component.isNewGameDialogOpen()).toBe(false);
    });

    it('should not create game if form invalid', async () => {
      component.openNewGameDialog();
      fixture.detectChanges();

      component.newGameName.setValue('Name🙂');
      expect(component.newGameFormGroup.invalid).toBe(true);

      await component.createGame();

      expect(MINPOKER_GAME_SERVICE_MOCK.createGame).not.toHaveBeenCalled();
      expect(component.isNewGameDialogOpen()).toBe(true);
    });

    it('should show error when createGame rejects', async () => {
      component.openNewGameDialog();
      fixture.detectChanges();

      component.newGameName.setValue('Valid Name');
      MINPOKER_GAME_SERVICE_MOCK.createGame.mockRejectedValue(new Error('Create failed'));

      await component.createGame();

      expect(component.isError()).toBe(true);
      expect(component.errorMessage()).toBe('Create failed');
    });

    it('should show fallback error when createGame rejects with non-error', async () => {
      component.openNewGameDialog();
      fixture.detectChanges();

      component.newGameName.setValue('Valid Name');
      MINPOKER_GAME_SERVICE_MOCK.createGame.mockRejectedValue('unexpected');

      await component.createGame();

      expect(component.isError()).toBe(true);
      expect(component.errorMessage()).toBe('Spiel konnte nicht erstellt werden.');
    });
  });

  it('should show fallback error state when loading games fails with non-error', async () => {
    resolveLoadGames?.();
    await fixture.whenStable();

    MINPOKER_GAME_SERVICE_MOCK.loadMyGames.mockRejectedValue('unexpected');

    component.loadGames();
    await fixture.whenStable();

    expect(component.isLoading()).toBe(false);
    expect(component.isError()).toBe(true);
    expect(component.errorMessage()).toBe('Spiele konnten nicht geladen werden. Bitte versuche es erneut.');
  });

  describe('navigateToGame()', () => {
    it('should call routingService.navigateToMinPokerGame with the game id', () => {
      ROUTING_SERVICE_MOCK.navigateToMinPokerGame.mockClear();

      component.navigateToGame('some-game-id');

      expect(ROUTING_SERVICE_MOCK.navigateToMinPokerGame).toHaveBeenCalledWith('some-game-id');
    });

    describe('copyGameLink()', () => {
      let clipboard: { writeText: ReturnType<typeof vi.fn> };
      let clipboardDescriptor: PropertyDescriptor | undefined;

      beforeEach(() => {
        clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
        clipboard = { writeText: vi.fn().mockResolvedValue(undefined) };
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: clipboard });
        ROUTING_SERVICE_MOCK.getMinPokerGameUrl.mockReturnValue('https://minfactory.com/minpoker/game-1');
      });

      afterEach(() => {
        if (clipboardDescriptor) {
          Object.defineProperty(navigator, 'clipboard', clipboardDescriptor);
        } else {
          Reflect.deleteProperty(navigator, 'clipboard');
        }
        ROUTING_SERVICE_MOCK.getMinPokerGameUrl.mockReset();
      });

      it('copies the stable game URL and reports success', async () => {
        await component.copyGameLink('game-1', new MouseEvent('click'));

        expect(ROUTING_SERVICE_MOCK.getMinPokerGameUrl).toHaveBeenCalledWith('game-1');
        expect(clipboard.writeText).toHaveBeenCalledWith('https://minfactory.com/minpoker/game-1');
        expect(component.shareMessage()).toBe('Partielink wurde in die Zwischenablage kopiert.');
      });

      it('reports a clipboard failure', async () => {
        clipboard.writeText.mockRejectedValue(new Error('Clipboard unavailable'));

        await component.copyGameLink('game-1', new MouseEvent('click'));

        expect(component.shareMessage()).toBe('Clipboard unavailable');
      });
    });
  });

  describe('delete game dialog', () => {
    beforeEach(() => {
      MINPOKER_GAME_SERVICE_MOCK.deleteGame.mockClear();
      MINPOKER_GAME_SERVICE_MOCK.deleteGame.mockResolvedValue(undefined);
    });

    it('should open delete dialog when openDeleteDialog is called', () => {
      const event: MouseEvent = new MouseEvent('click');
      component.openDeleteDialog('game-1', event);

      expect(component.isDeleteDialogOpen()).toBe(true);
    });

    it('should close delete dialog and clear gameIdToDelete when cancelDeleteGame is called', () => {
      const event: MouseEvent = new MouseEvent('click');
      component.openDeleteDialog('game-1', event);

      component.cancelDeleteGame();

      expect(component.isDeleteDialogOpen()).toBe(false);
    });

    it('should call deleteGame and close dialog when confirmDeleteGame is called with a valid gameId', async () => {
      const event: MouseEvent = new MouseEvent('click');
      component.openDeleteDialog('game-1', event);

      await component.confirmDeleteGame();

      expect(MINPOKER_GAME_SERVICE_MOCK.deleteGame).toHaveBeenCalledWith('game-1');
      expect(component.isDeleteDialogOpen()).toBe(false);
    });

    it('should show error when deleteGame rejects with an Error', async () => {
      const event: MouseEvent = new MouseEvent('click');
      component.openDeleteDialog('game-1', event);
      MINPOKER_GAME_SERVICE_MOCK.deleteGame.mockRejectedValue(new Error('Delete failed'));

      await component.confirmDeleteGame();

      expect(component.isError()).toBe(true);
      expect(component.errorMessage()).toBe('Delete failed');
    });

    it('should show fallback error message when deleteGame rejects with non-Error', async () => {
      const event: MouseEvent = new MouseEvent('click');
      component.openDeleteDialog('game-1', event);
      MINPOKER_GAME_SERVICE_MOCK.deleteGame.mockRejectedValue('unexpected error');

      await component.confirmDeleteGame();

      expect(component.isError()).toBe(true);
      expect(component.errorMessage()).toBe('Spiel konnte nicht gelöscht werden.');
    });

    it('should close dialog without calling deleteGame when no gameIdToDelete is set', async () => {
      await component.confirmDeleteGame();

      expect(MINPOKER_GAME_SERVICE_MOCK.deleteGame).not.toHaveBeenCalled();
      expect(component.isDeleteDialogOpen()).toBe(false);
    });
  });
});
