import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MinRpsMove } from '../../../../core/generated';
import { ROUTING_SERVICE_MOCK } from '../../../../core/routing/mocks/routing.service.mock';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { Color } from '../../../../shared/enums/color.enum';
import { MINRPS_SINGLEPLAYER_SERVICE_MOCK } from '../../mocks/minrps-singleplayer.service.mock';
import { MinRpsSingleplayerService } from '../../services/minrps-singleplayer.service';
import { MinRpsSingleplayerComponent } from './minrps-singleplayer.component';

describe('MinRpsSingleplayerComponent', () => {
  let component: MinRpsSingleplayerComponent;
  let fixture: ComponentFixture<MinRpsSingleplayerComponent>;

  beforeEach(async () => {
    MINRPS_SINGLEPLAYER_SERVICE_MOCK.playGame.mockClear();
    MINRPS_SINGLEPLAYER_SERVICE_MOCK.checkAvailability.mockClear();
    MINRPS_SINGLEPLAYER_SERVICE_MOCK.selectMove.mockClear();
    MINRPS_SINGLEPLAYER_SERVICE_MOCK.setupNewGame.mockClear();
    ROUTING_SERVICE_MOCK.navigateToMinRps.mockClear();

    await TestBed.configureTestingModule({
      imports: [MinRpsSingleplayerComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: MinRpsSingleplayerService, useValue: MINRPS_SINGLEPLAYER_SERVICE_MOCK },
        { provide: RoutingService, useValue: ROUTING_SERVICE_MOCK },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MinRpsSingleplayerComponent);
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

  it('should inject game signal from service', () => {
    expect(component.game).toBe(MINRPS_SINGLEPLAYER_SERVICE_MOCK.game);
  });

  it('should render minRobo above the player', () => {
    const opponentSide: HTMLElement = fixture.nativeElement.querySelector('[data-testid="opponent-side"]');
    const playerSide: HTMLElement = fixture.nativeElement.querySelector('[data-testid="player-side"]');

    expect(opponentSide.compareDocumentPosition(playerSide) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('should have selectable moves array', () => {
    expect(component.selectableMoves).toEqual([MinRpsMove.Rock, MinRpsMove.Paper, MinRpsMove.Scissors]);
  });

  describe('submitText computed signal', () => {
    it('should return "Wähle einen Zug" when no move is selected', () => {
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

  describe('ngOnInit()', () => {
    it('should trigger new game setup process', () => {
      component.ngOnInit();
      expect(MINRPS_SINGLEPLAYER_SERVICE_MOCK.setupNewGame).toHaveBeenCalledWith(true);
    });
  });

  describe('ngOnDestroy()', () => {
    it('should resolve any pending canDeactivate promise with false', async () => {
      const promise = component.canDeactivate();
      component.ngOnDestroy();
      await expect(promise).resolves.toEqual(false);
    });

    it('should reset the game service on destroy', () => {
      MINRPS_SINGLEPLAYER_SERVICE_MOCK.setupNewGame.mockClear();

      fixture.destroy();

      expect(MINRPS_SINGLEPLAYER_SERVICE_MOCK.setupNewGame).toHaveBeenCalledWith(true);
    });

    it('should remove the beforeunload listener on destroy', () => {
      fixture.destroy();
      const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;

      window.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('beforeunload', () => {
    it('should request confirmation while the game view is active', () => {
      const event = new Event('beforeunload', { cancelable: true }) as BeforeUnloadEvent;

      window.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });
  });

  describe('playGame()', () => {
    it('should trigger play game process', async () => {
      MINRPS_SINGLEPLAYER_SERVICE_MOCK.playGame.mockResolvedValue(undefined);
      await component.playGame();
      expect(MINRPS_SINGLEPLAYER_SERVICE_MOCK.playGame).toHaveBeenCalled();
    });
  });

  describe('checkAvailability()', () => {
    it('should request a manual availability check', () => {
      component.checkAvailability();
      expect(MINRPS_SINGLEPLAYER_SERVICE_MOCK.checkAvailability).toHaveBeenCalled();
    });
  });

  describe('selectMove()', () => {
    it('should update selectedMove with Rock', () => {
      component.selectMove(MinRpsMove.Rock);
      expect(component.selectedMove()).toBe(MinRpsMove.Rock);
    });

    it('should update selectedMove with Paper', () => {
      component.selectMove(MinRpsMove.Paper);
      expect(component.selectedMove()).toBe(MinRpsMove.Paper);
    });

    it('should update selectedMove with Scissors', () => {
      component.selectMove(MinRpsMove.Scissors);
      expect(component.selectedMove()).toBe(MinRpsMove.Scissors);
    });
  });

  describe('canDeactivate()', () => {
    it('should open the leave dialog', () => {
      component.isLeaveDialogOpen.set(false);
      component.canDeactivate();
      expect(component.isLeaveDialogOpen()).toBe(true);
    });

    it('should return a Promise', async () => {
      const result = component.canDeactivate();
      expect(result).toBeInstanceOf(Promise);
      component.confirmLeave();
      await expect(result).resolves.toEqual(true);
    });

    it('should resolve previous pending promise with false when called again', async () => {
      const firstPromise = component.canDeactivate();
      component.canDeactivate();
      await expect(firstPromise).resolves.toEqual(false);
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
