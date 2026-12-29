import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { ROUTING_SERVICE_MOCK } from '../../../../core/routing/mocks/routing.service.mock';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { Color } from '../../../../shared/enums/color.enum';
import {
  MINPOKER_MULTIPLAYER_ERROR_MESSAGE_SIGNAL,
  MINPOKER_MULTIPLAYER_GAME_SIGNAL,
  MINPOKER_MULTIPLAYER_PLAYER_ID_SIGNAL,
  MINPOKER_MULTIPLAYER_SERVICE_MOCK,
} from '../../mocks/minpoker-multiplayer.service.mock';
import { MinPokerGameSeatVm, MinPokerGameVm } from '../../models/viewmodels/minpoker-game.vm';
import { MinPokerMultiplayerService } from '../../services/minpoker-multiplayer.service';
import { MinPokerGameComponent } from './minpoker-game.component';

const ACTIVATED_ROUTE_MOCK = {
  snapshot: { paramMap: { get: vi.fn().mockName('get').mockReturnValue('game-id-1') } },
};

describe('MinPokerGameComponent', () => {
  let component: MinPokerGameComponent;
  let fixture: ComponentFixture<MinPokerGameComponent>;

  beforeEach(async () => {
    ACTIVATED_ROUTE_MOCK.snapshot.paramMap.get.mockClear();
    ACTIVATED_ROUTE_MOCK.snapshot.paramMap.get.mockReturnValue('game-id-1');

    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(new MinPokerGameVm());
    MINPOKER_MULTIPLAYER_PLAYER_ID_SIGNAL.set('');
    MINPOKER_MULTIPLAYER_ERROR_MESSAGE_SIGNAL.set('');

    MINPOKER_MULTIPLAYER_SERVICE_MOCK.connect.mockClear();
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.disconnect.mockClear();
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.leaveGame.mockClear();
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.seatGame.mockClear();
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.setGameId.mockClear();

    await TestBed.configureTestingModule({
      imports: [MinPokerGameComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ActivatedRoute, useValue: ACTIVATED_ROUTE_MOCK },
        { provide: MinPokerMultiplayerService, useValue: MINPOKER_MULTIPLAYER_SERVICE_MOCK },
        { provide: RoutingService, useValue: ROUTING_SERVICE_MOCK },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MinPokerGameComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have Color enum available', () => {
    expect(component.Color).toBe(Color);
  });

  it('should render root layout container in template', () => {
    const rootContainer = fixture.nativeElement.firstElementChild as HTMLElement;

    expect(rootContainer).toBeTruthy();
    expect(rootContainer.classList.contains('flex')).toBe(true);
    expect(rootContainer.classList.contains('h-full')).toBe(true);
    expect(rootContainer.classList.contains('flex-col')).toBe(true);
  });

  it('should display a message when joining the game is rejected', () => {
    MINPOKER_MULTIPLAYER_ERROR_MESSAGE_SIGNAL.set('Der Beitritt zur Partie wurde abgelehnt.');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Der Beitritt zur Partie wurde abgelehnt.');
  });

  it('should render community cards', () => {
    expect(component.communityCards.length).toBe(5);
    expect(component.communityCards).toEqual(['?', '?', '?', '?', '?']);
  });

  it('should render initial hand as empty', () => {
    expect(component.hand()).toEqual([]);
  });

  describe('isRoundActive', () => {
    it('should be false when hand is empty', () => {
      expect(component.isRoundActive()).toBe(false);
    });

    it('should be true when hand has cards', () => {
      const vm = new MinPokerGameVm();
      vm.hand = ['Ah', 'Kd'];
      MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(vm);
      fixture.detectChanges();

      expect(component.isRoundActive()).toBe(true);
    });
  });

  it('should have initial betAmount of 2', () => {
    expect(component.betAmount()).toBe(2);
  });

  it('should have initial callAmount of 120', () => {
    expect(component.callAmount()).toBe(120);
  });

  it('should have potAmount of 240', () => {
    expect(component.potAmount()).toBe(240);
  });

  it('should update betAmount on onBetChange', () => {
    component.onBetChange(300);

    expect(component.betAmount()).toBe(300);
  });

  it('should expose avatar options with labels and image paths', () => {
    expect(component.avatarOptions.length).toBe(9);
    expect(component.avatarOptions[0]).toEqual(
      expect.objectContaining({
        imageSrc: 'assets/svgs/minpoker/avatars/man-1.svg',
        label: 'Man 1',
        value: 'man-1.svg',
      }),
    );
  });

  it('should return avatar asset path', () => {
    expect(component.getAvatarPath('woman-3.svg')).toBe('assets/svgs/minpoker/avatars/woman-3.svg');
  });

  it('should allow calling action handlers without errors', () => {
    expect(() => {
      component.onCall();
      component.onFold();
      component.onRaise();
    }).not.toThrow();
  });

  describe('heroBetAmount', () => {
    it('should have heroBetAmount signal', () => {
      expect(component.heroBetAmount()).toBe(2);
    });

    it('should update heroBetAmount when betAmount changes', () => {
      component.onBetChange(250);

      expect(component.heroBetAmount()).toBe(250);
    });
  });

  describe('ngOnInit()', () => {
    it('should set game id from route params', () => {
      expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.setGameId).toHaveBeenCalledWith('game-id-1');
    });

    it('should connect the multiplayer service', () => {
      expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.connect).toHaveBeenCalledTimes(1);
    });
  });

  describe('ngOnDestroy()', () => {
    it('should call leaveGame before disconnect', () => {
      const callOrder: string[] = [];
      MINPOKER_MULTIPLAYER_SERVICE_MOCK.leaveGame.mockImplementation(() => callOrder.push('leaveGame'));
      MINPOKER_MULTIPLAYER_SERVICE_MOCK.disconnect.mockImplementation(() => callOrder.push('disconnect'));

      component.ngOnDestroy();

      expect(callOrder).toEqual(['leaveGame', 'disconnect']);
    });

    it('should disconnect the multiplayer service', () => {
      component.ngOnDestroy();

      expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.disconnect).toHaveBeenCalledTimes(1);
    });
  });

  describe('opponents signal', () => {
    it('should reflect the seats from the multiplayer service game', () => {
      expect(component.opponents()).toBe(MINPOKER_MULTIPLAYER_SERVICE_MOCK.game().seats);
    });
  });

  describe('table perspective', () => {
    it('should show observer top and bottom seat order as 1-2-3 and 6-5-4', () => {
      const vm = new MinPokerGameVm();
      vm.isObserver = true;
      vm.seats = new Array(6).fill(null);
      MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(vm);
      fixture.detectChanges();

      expect(component.topSeats().map((seat) => seat.seatIndex)).toEqual([0, 1, 2]);
      expect(component.bottomObserverSeats().map((seat) => seat.seatIndex)).toEqual([5, 4, 3]);
    });

    it('should rotate top seats around hero seat in player view', () => {
      const heroSeat = new MinPokerGameSeatVm();
      heroSeat.id = 'hero-id';
      heroSeat.name = 'Hero';
      heroSeat.avatar = 'man-1.svg';
      heroSeat.seat = 3;

      const vm = new MinPokerGameVm();
      vm.isObserver = false;
      vm.seats = new Array(6).fill(null);
      vm.seats[3] = heroSeat;
      MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(vm);
      MINPOKER_MULTIPLAYER_PLAYER_ID_SIGNAL.set('hero-id');
      fixture.detectChanges();

      expect(component.topSeats().map((seat) => seat.seatIndex)).toEqual([4, 5, 0, 1, 2]);
    });
  });

  describe('openSeatDialog()', () => {
    it('should open seat dialog for an empty seat', async () => {
      const vm = new MinPokerGameVm();
      vm.seats = new Array(6).fill(null);
      MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(vm);
      fixture.detectChanges();

      component.openSeatDialog(2);
      await fixture.whenStable();

      expect(component.isSeatDialogOpen()).toBe(true);
      expect(component.selectedSeatIndex()).toBe(2);
    });

    it('should not open seat dialog for an occupied seat', async () => {
      const seat = new MinPokerGameSeatVm();
      seat.id = 'p1';
      const vm = new MinPokerGameVm();
      vm.seats = [seat, null, null, null, null, null];
      MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(vm);
      fixture.detectChanges();

      component.openSeatDialog(0);
      await fixture.whenStable();

      expect(component.isSeatDialogOpen()).toBe(false);
    });

    it('should not open seat dialog for invalid index', async () => {
      const vm = new MinPokerGameVm();
      vm.seats = new Array(6).fill(null);
      MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(vm);
      fixture.detectChanges();

      component.openSeatDialog(-1);
      await fixture.whenStable();
      expect(component.isSeatDialogOpen()).toBe(false);

      component.openSeatDialog(vm.seats.length);
      await fixture.whenStable();
      expect(component.isSeatDialogOpen()).toBe(false);
    });

    it('should not open seat dialog when user is not observer', async () => {
      const vm = new MinPokerGameVm();
      vm.isObserver = false;
      vm.seats = new Array(6).fill(null);
      MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(vm);
      fixture.detectChanges();

      component.openSeatDialog(2);
      await fixture.whenStable();

      expect(component.isSeatDialogOpen()).toBe(false);
    });
  });

  describe('closeSeatDialog()', () => {
    it('should close seat dialog and reset selected seat', async () => {
      const vm = new MinPokerGameVm();
      vm.seats = new Array(6).fill(null);
      MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(vm);
      fixture.detectChanges();
      component.openSeatDialog(3);
      await fixture.whenStable();

      component.closeSeatDialog();

      expect(component.isSeatDialogOpen()).toBe(false);
      expect(component.selectedSeatIndex()).toBe(-1);
    });
  });

  describe('seatGame()', () => {
    beforeEach(async () => {
      const vm = new MinPokerGameVm();
      vm.seats = new Array(6).fill(null);
      MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(vm);
      fixture.detectChanges();
      component.openSeatDialog(2);
      await fixture.whenStable();
    });

    it('should call multiplayerService.seatGame with correct arguments', () => {
      component.seatName.setValue('Chris');
      component.seatAvatar.setValue('man-4.svg');

      component.seatGame();

      expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.seatGame).toHaveBeenCalledWith('Chris', 'man-4.svg', 2);
    });

    it('should close the seat dialog after seating', () => {
      component.seatName.setValue('Chris');
      component.seatAvatar.setValue('man-4.svg');

      component.seatGame();

      expect(component.isSeatDialogOpen()).toBe(false);
    });

    it('should not call seatGame when form is invalid', () => {
      component.seatGame();

      expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.seatGame).not.toHaveBeenCalled();
      expect(component.isSeatDialogOpen()).toBe(true);
    });

    it('should not call seatGame when no seat is selected', () => {
      component.closeSeatDialog();
      component.seatName.setValue('Chris');
      component.seatAvatar.setValue('man-4.svg');

      component.seatGame();

      expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.seatGame).not.toHaveBeenCalled();
    });

    it('should not call seatGame when trimmed name is empty', () => {
      component.seatName.setValue('   ');
      component.seatAvatar.setValue('man-4.svg');

      component.seatGame();

      expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.seatGame).not.toHaveBeenCalled();
      expect(component.isSeatDialogOpen()).toBe(true);
    });
  });

  describe('Leave Game Dialog', () => {
    it('should initialize with isLeaveDialogOpen closed', () => {
      expect(component.isLeaveDialogOpen()).toBe(false);
    });

    it('should open leave dialog on canDeactivate()', () => {
      void component.canDeactivate();

      expect(component.isLeaveDialogOpen()).toBe(true);
    });

    it('should close an open seat dialog when canDeactivate is called', async () => {
      const vm = new MinPokerGameVm();
      vm.seats = new Array(6).fill(null);
      MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(vm);
      fixture.detectChanges();
      component.openSeatDialog(4);
      await fixture.whenStable();

      void component.canDeactivate();

      expect(component.isSeatDialogOpen()).toBe(false);
      expect(component.selectedSeatIndex()).toBe(-1);
    });

    it('should close leave dialog on cancelLeave()', () => {
      component.isLeaveDialogOpen.set(true);
      component.cancelLeave();

      expect(component.isLeaveDialogOpen()).toBe(false);
    });

    it('should resolve canDeactivate with true on confirmLeave()', async () => {
      const promise = component.canDeactivate();
      component.confirmLeave();

      await expect(promise).resolves.toEqual(true);
      expect(component.isLeaveDialogOpen()).toBe(false);
    });

    it('should resolve canDeactivate with false on cancelLeave()', async () => {
      const promise = component.canDeactivate();
      component.cancelLeave();

      await expect(promise).resolves.toEqual(false);
      expect(component.isLeaveDialogOpen()).toBe(false);
    });

    it('should resolve pending canDeactivate with false on destroy', async () => {
      const promise = component.canDeactivate();

      component.ngOnDestroy();

      await expect(promise).resolves.toEqual(false);
    });

    it('should resolve a previous pending canDeactivate with false before opening a new one', async () => {
      const firstPromise = component.canDeactivate();
      const secondPromise = component.canDeactivate();

      await expect(firstPromise).resolves.toEqual(false);

      component.confirmLeave();

      await expect(secondPromise).resolves.toEqual(true);
    });
  });

  describe('shareGameUrl()', () => {
    it('should call clipboard API', async () => {
      const clipboardSpy = vi.fn().mockName('writeText').mockResolvedValue(undefined);
      const originalClipboard = navigator.clipboard;

      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: clipboardSpy },
      });

      component.shareGameUrl();
      await Promise.resolve();

      expect(clipboardSpy).toHaveBeenCalledWith(globalThis.location.href);

      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: originalClipboard,
      });
    });
  });
});
