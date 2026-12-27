import type { Mock } from 'vitest';
import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { MinRpsMove, MinRpsResult } from '../../../../core/generated';
import { ROUTING_SERVICE_MOCK } from '../../../../core/routing/mocks/routing.service.mock';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { Color } from '../../../../shared/enums/color.enum';
import { MinRpsMultiplayerConnectionState } from '../../models/enums/minrps-multiplayer-connection-state.enum';
import { MINRPS_MULTIPLAYER_SERVICE_MOCK } from '../../mocks/minrps-multiplayer.service.mock';
import { MinRpsMultiplayerViewModel } from '../../models/viewmodels/minrps-multiplayer.viewmodel';
import { MinRpsMultiplayerService } from '../../services/minrps-multiplayer.service';
import { MinRpsMultiplayerComponent } from './minrps-multiplayer.component';

describe('MinRpsMultiplayerComponent', () => {
  let component: MinRpsMultiplayerComponent;
  let fixture: ComponentFixture<MinRpsMultiplayerComponent>;
  let clipboardWriteTextSpy: Mock;

  const createViewModel = (overrides: Partial<MinRpsMultiplayerViewModel> = {}): MinRpsMultiplayerViewModel => {
    const vm = new MinRpsMultiplayerViewModel();
    vm.gameId = 'test-id';
    vm.heroMove = MinRpsMove.None;
    vm.heroName = '';
    vm.isObserver = false;
    vm.observerCount = 0;
    vm.canTakeHeroSeat = false;
    vm.canTakeVillainSeat = false;
    vm.resultHistory = [];
    vm.result = MinRpsResult.None;
    vm.villainMove = MinRpsMove.None;
    vm.villainName = '';
    Object.assign(vm, overrides);
    return vm;
  };

  beforeEach(async () => {
    clipboardWriteTextSpy = vi.fn().mockName('writeText').mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: clipboardWriteTextSpy,
      },
    });

    ROUTING_SERVICE_MOCK.navigateToMinRpsOverview.mockClear();
    MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(createViewModel());
    MINRPS_MULTIPLAYER_SERVICE_MOCK.participantChange.set(null);
    MINRPS_MULTIPLAYER_SERVICE_MOCK.connectionState.set(MinRpsMultiplayerConnectionState.Joined);
    MINRPS_MULTIPLAYER_SERVICE_MOCK.connectionError.set(null);
    MINRPS_MULTIPLAYER_SERVICE_MOCK.mutationPending.set(false);
    MINRPS_MULTIPLAYER_SERVICE_MOCK.syncRequired.set(false);
    MINRPS_MULTIPLAYER_SERVICE_MOCK.syncPending.set(false);
    MINRPS_MULTIPLAYER_SERVICE_MOCK.commandError.set(null);
    MINRPS_MULTIPLAYER_SERVICE_MOCK.selectMove(MinRpsMove.None);
    MINRPS_MULTIPLAYER_SERVICE_MOCK.joinGame.mockClear();
    MINRPS_MULTIPLAYER_SERVICE_MOCK.disconnect.mockClear();
    MINRPS_MULTIPLAYER_SERVICE_MOCK.seatGame.mockClear();
    MINRPS_MULTIPLAYER_SERVICE_MOCK.syncGame.mockClear();
    MINRPS_MULTIPLAYER_SERVICE_MOCK.selectMove.mockClear();
    MINRPS_MULTIPLAYER_SERVICE_MOCK.setGameId.mockClear();
    MINRPS_MULTIPLAYER_SERVICE_MOCK.playGame.mockClear();
    MINRPS_MULTIPLAYER_SERVICE_MOCK.releaseSeat.mockClear();

    const mockActivatedRoute = {
      snapshot: {
        paramMap: convertToParamMap({ id: 'test-id' }),
      },
      queryParams: of({ id: 'test-id' }),
    };

    await TestBed.configureTestingModule({
      imports: [MinRpsMultiplayerComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: RoutingService, useValue: ROUTING_SERVICE_MOCK },
        { provide: MinRpsMultiplayerService, useValue: MINRPS_MULTIPLAYER_SERVICE_MOCK },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MinRpsMultiplayerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have Color enum available', () => {
    expect(component.Color).toBe(Color);
  });

  it('should have MinRpsMove enum available', () => {
    expect(component.MinRpsMove).toBe(MinRpsMove);
  });

  it('should have selectable moves array', () => {
    expect(component.SELECTABLE_MOVES).toEqual([MinRpsMove.Rock, MinRpsMove.Paper, MinRpsMove.Scissors]);
  });

  describe('ngOnInit()', () => {
    it('should call setGameId with route id', () => {
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.setGameId).toHaveBeenCalledWith('test-id');
    });

    it('should request a join through the multiplayer service', () => {
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.joinGame).toHaveBeenCalled();
    });

    it('navigates to the overview after a disconnect and closes the leave dialog', async () => {
      const leavePromise = component.canDeactivate();
      MINRPS_MULTIPLAYER_SERVICE_MOCK.connectionState.set(MinRpsMultiplayerConnectionState.JoinError);
      fixture.detectChanges();
      await fixture.whenStable();

      await expect(leavePromise).resolves.toBe(false);
      expect(component.isLeaveDialogOpen()).toBe(false);
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.disconnect).toHaveBeenCalled();
      expect(ROUTING_SERVICE_MOCK.navigateToMinRpsOverview).toHaveBeenCalledWith(
        'Die Verbindung zum Spiel wurde unterbrochen.',
      );
    });
  });

  describe('ngOnDestroy()', () => {
    it('should disconnect the socket on destroy without sending a leave command', () => {
      component.ngOnDestroy();
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.disconnect).toHaveBeenCalled();
    });

    it('should resolve any pending canDeactivate promise with false', async () => {
      const promise = component.canDeactivate();
      component.ngOnDestroy();
      await expect(promise).resolves.toEqual(false);
    });

    it('should remove the beforeunload listener on destroy', () => {
      fixture.destroy();
      const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;

      window.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('beforeunload', () => {
    it('should request confirmation while joined', () => {
      const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;

      window.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('should not request confirmation after an unexpected disconnect', async () => {
      MINRPS_MULTIPLAYER_SERVICE_MOCK.connectionState.set(MinRpsMultiplayerConnectionState.JoinError);
      fixture.detectChanges();
      await fixture.whenStable();
      const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;

      window.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('submitText computed signal', () => {
    it('should return "Wähle einen Zug" when no move selected', () => {
      component.selectMove(MinRpsMove.None);
      expect(component.submitText()).toBe('Wähle einen Zug');
    });

    it('should return "Spiele Stein!" when rock is selected', () => {
      component.selectMove(MinRpsMove.Rock);
      expect(component.submitText()).toBe('Spiele Stein!');
    });

    it('should return "Spiele Papier!" when paper is selected', () => {
      component.selectMove(MinRpsMove.Paper);
      expect(component.submitText()).toBe('Spiele Papier!');
    });

    it('should return "Spiele Schere!" when scissors is selected', () => {
      component.selectMove(MinRpsMove.Scissors);
      expect(component.submitText()).toBe('Spiele Schere!');
    });

    it('should return empty string for unknown move', () => {
      component.selectMove('unknown' as MinRpsMove);
      expect(component.submitText()).toBe('');
    });
  });

  describe('playGame()', () => {
    it('should call multiplayerService.playGame when not observer', () => {
      MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(createViewModel({ isObserver: false }));
      component.playGame();
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.playGame).toHaveBeenCalled();
    });

    it('should not call multiplayerService.playGame when is observer', () => {
      MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(createViewModel({ isObserver: true }));
      component.playGame();
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.playGame).not.toHaveBeenCalled();
    });
  });

  describe('result history', () => {
    it('should render history entries in player view', () => {
      MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(
        createViewModel({ isObserver: false, resultHistory: [MinRpsResult.Player1, MinRpsResult.Draw] }),
      );
      fixture.detectChanges();

      const historyItems: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll(
        '[data-testid="result-history-item"]',
      );

      expect(historyItems).toHaveLength(2);
    });

    describe('layout', () => {
      it('should render player 2 above player 1 for observers', () => {
        MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(
          createViewModel({ isObserver: true, heroName: 'Spieler 1', villainName: 'Spieler 2' }),
        );
        fixture.detectChanges();
        const player2Side: HTMLElement = fixture.nativeElement.querySelector('[data-testid="spectator-player-2-side"]');
        const player1Side: HTMLElement = fixture.nativeElement.querySelector('[data-testid="spectator-player-1-side"]');

        expect(player2Side.compareDocumentPosition(player1Side) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      });

      it('should render the participant below the opponent after taking either seat', () => {
        MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(
          createViewModel({ isObserver: false, heroName: 'Spieler 2', villainName: 'Spieler 1' }),
        );
        fixture.detectChanges();
        const opponentSide: HTMLElement = fixture.nativeElement.querySelector('[data-testid="opponent-side"]');
        const playerSide: HTMLElement = fixture.nativeElement.querySelector('[data-testid="player-side"]');

        expect(opponentSide.compareDocumentPosition(playerSide) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      });
    });

    it('should render neutral history entries for observers', () => {
      MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(
        createViewModel({
          isObserver: true,
          resultHistory: [MinRpsResult.Player1, MinRpsResult.Player2],
        }),
      );
      fixture.detectChanges();

      const historyItems: NodeListOf<HTMLElement> = fixture.nativeElement.querySelectorAll(
        '[data-testid="result-history-item"]',
      );

      expect(Array.from(historyItems).map((item: HTMLElement) => item.getAttribute('aria-label'))).toEqual([
        'Ergebnis 1: Sieg Spieler 1',
        'Ergebnis 2: Sieg Spieler 2',
      ]);
    });
  });

  describe('shareGameUrl()', () => {
    it('should copy the current browser url to the clipboard before reporting success', async () => {
      await component.shareGameUrl();

      expect(clipboardWriteTextSpy).toHaveBeenCalledWith(globalThis.location.href);
      expect(component.snackbarMessage()).toBe('Link kopiert');
    });

    it('should open the share snackbar after copying', async () => {
      await component.shareGameUrl();

      expect(component.isSnackbarOpen()).toBe(true);
    });

    it('should report a copy failure without showing a success message', async () => {
      clipboardWriteTextSpy.mockRejectedValueOnce(new Error('Clipboard unavailable'));

      await component.shareGameUrl();

      expect(component.snackbarMessage()).toBe('Link konnte nicht kopiert werden');
      expect(component.isSnackbarOpen()).toBe(true);
    });
  });

  describe('closeSnackbar()', () => {
    it('should close the snackbar and clear its message', () => {
      component.isSnackbarOpen.set(true);
      component.snackbarMessage.set('Hinweis');

      component.closeSnackbar();

      expect(component.isSnackbarOpen()).toBe(false);
      expect(component.snackbarMessage()).toBe('');
    });
  });

  it('shows a temporary notice when a participant changes', async () => {
    MINRPS_MULTIPLAYER_SERVICE_MOCK.participantChange.set({ type: 'player-joined' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.isSnackbarOpen()).toBe(true);
    expect(component.snackbarMessage()).toBe('Ein Mitspieler ist beigetreten.');
  });

  describe('selectMove()', () => {
    it('should set selectedMove to Rock', () => {
      component.selectMove(MinRpsMove.Rock);
      expect(component.selectedMove()).toBe(MinRpsMove.Rock);
    });

    it('should set selectedMove to Paper', () => {
      component.selectMove(MinRpsMove.Paper);
      expect(component.selectedMove()).toBe(MinRpsMove.Paper);
    });

    it('should set selectedMove to Scissors', () => {
      component.selectMove(MinRpsMove.Scissors);
      expect(component.selectedMove()).toBe(MinRpsMove.Scissors);
    });

    it('should not update selectedMove when observer', () => {
      MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(createViewModel({ isObserver: true }));
      component.selectMove(MinRpsMove.Rock);
      expect(component.selectedMove()).toBe(MinRpsMove.None);
    });

    it('should not update selectedMove when hero has already selected a move', () => {
      MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(createViewModel({ heroHasSelectedMove: true }));
      component.selectMove(MinRpsMove.Rock);
      expect(component.selectedMove()).toBe(MinRpsMove.None);
    });
  });

  describe('seatGame()', () => {
    it('should take the selected free seat directly without asking for a name', () => {
      MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(createViewModel({ canTakeHeroSeat: true }));

      component.seatGame(1);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.seatGame).toHaveBeenCalledWith(1);
      expect(fixture.nativeElement.querySelector('min-input')).toBeNull();
    });

    it('should not take an unavailable seat or mutate while sync is required', () => {
      MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(createViewModel({ canTakeHeroSeat: false }));
      component.seatGame(1);
      MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(createViewModel({ canTakeHeroSeat: true }));
      MINRPS_MULTIPLAYER_SERVICE_MOCK.syncRequired.set(true);
      component.seatGame(1);

      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.seatGame).not.toHaveBeenCalled();
    });
  });

  describe('releaseSeat confirmation', () => {
    it('does not release the seat when the confirmation is cancelled', () => {
      component.isReleaseSeatDialogOpen.set(true);

      component.closeReleaseSeatDialog();

      expect(component.isReleaseSeatDialogOpen()).toBe(false);
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.releaseSeat).not.toHaveBeenCalled();
    });

    it('releases the seat only after confirmation', () => {
      component.isReleaseSeatDialogOpen.set(true);

      component.confirmReleaseSeat();

      expect(component.isReleaseSeatDialogOpen()).toBe(false);
      expect(MINRPS_MULTIPLAYER_SERVICE_MOCK.releaseSeat).toHaveBeenCalledOnce();
    });
  });

  it('marks the current player seat as belonging to the participant', () => {
    MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(createViewModel({ isObserver: false }));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Du');
  });

  it('shows the current spectator count for players and spectators', () => {
    MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(createViewModel({ isObserver: true, observerCount: 1 }));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('1 Zuschauer');

    MINRPS_MULTIPLAYER_SERVICE_MOCK.game.set(createViewModel({ isObserver: false, observerCount: 0 }));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('0 Zuschauer');
  });

  describe('canDeactivate()', () => {
    it('should open the leave dialog', () => {
      component.isLeaveDialogOpen.set(false);
      component.canDeactivate();
      expect(component.isLeaveDialogOpen()).toBe(true);
    });

    it('should return a Promise', () => {
      const result = component.canDeactivate();
      expect(result).toBeInstanceOf(Promise);
    });

    it('should resolve previous pending promise with false when called again', async () => {
      const firstPromise = component.canDeactivate();
      component.canDeactivate();
      await expect(firstPromise).resolves.toEqual(false);
    });

    it('should allow returning without confirmation when the game is not found', async () => {
      MINRPS_MULTIPLAYER_SERVICE_MOCK.connectionState.set(MinRpsMultiplayerConnectionState.NotFound);
      const result = component.canDeactivate();
      await expect(result).resolves.toEqual(true);
      expect(component.isLeaveDialogOpen()).toBe(false);
    });
  });

  describe('confirmLeave()', () => {
    it('should close the leave dialog', () => {
      component.isLeaveDialogOpen.set(true);
      component.canDeactivate();
      component.confirmLeave();
      expect(component.isLeaveDialogOpen()).toBe(false);
    });

    it('should resolve canDeactivate promise with true', async () => {
      const promise = component.canDeactivate();
      component.confirmLeave();
      await expect(promise).resolves.toEqual(true);
    });
  });

  describe('cancelLeave()', () => {
    it('should close the leave dialog', () => {
      component.isLeaveDialogOpen.set(true);
      component.canDeactivate();
      component.cancelLeave();
      expect(component.isLeaveDialogOpen()).toBe(false);
    });

    it('should resolve canDeactivate promise with false', async () => {
      const promise = component.canDeactivate();
      component.cancelLeave();
      await expect(promise).resolves.toEqual(false);
    });
  });
});
