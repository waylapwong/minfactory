import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { ROUTER_MOCK } from '../../../../core/routing/mocks/router.mock';
import { ROUTING_SERVICE_MOCK } from '../../../../core/routing/mocks/routing.service.mock';
import { RoutingService } from '../../../../core/routing/services/routing.service';
import { PlayingCardComponent } from '../../../../shared/components/playing-card/playing-card.component';
import {
  MINPOKER_MULTIPLAYER_ERROR_MESSAGE_SIGNAL,
  MINPOKER_MULTIPLAYER_GAME_SIGNAL,
  MINPOKER_MULTIPLAYER_PLAYER_ID_SIGNAL,
  MINPOKER_MULTIPLAYER_ACTION_PENDING_SIGNAL,
  MINPOKER_MULTIPLAYER_NEEDS_ACTION_SYNC_SIGNAL,
  MINPOKER_MULTIPLAYER_SERVICE_MOCK,
} from '../../mocks/minpoker-multiplayer.service.mock';
import { MinPokerBetAction } from '../../models/enums/minpoker-bet-action.enum';
import { MinPokerGameStatus } from '../../models/enums/minpoker-game-status.enum';
import { MinPokerBettingStreet } from '../../models/enums/minpoker-betting-street.enum';
import { MinPokerGameVm } from '../../models/viewmodels/minpoker-game.vm';
import { MinPokerMultiplayerService } from '../../services/minpoker-multiplayer.service';
import { MinPokerGameComponent } from './minpoker-game.component';

const ACTIVATED_ROUTE_MOCK = {
  snapshot: { paramMap: { get: vi.fn().mockName('get').mockReturnValue('game-id-1') } },
};

describe('MinPokerGameComponent', () => {
  let component: MinPokerGameComponent;
  let fixture: ComponentFixture<MinPokerGameComponent>;

  beforeEach(async () => {
    ROUTER_MOCK.getCurrentNavigation.mockReset().mockReturnValue(null);
    globalThis.history.replaceState({}, '');
    ACTIVATED_ROUTE_MOCK.snapshot.paramMap.get.mockClear();
    ACTIVATED_ROUTE_MOCK.snapshot.paramMap.get.mockReturnValue('game-id-1');
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(new MinPokerGameVm());
    MINPOKER_MULTIPLAYER_PLAYER_ID_SIGNAL.set('');
    MINPOKER_MULTIPLAYER_ERROR_MESSAGE_SIGNAL.set('');
    MINPOKER_MULTIPLAYER_ACTION_PENDING_SIGNAL.set(false);
    MINPOKER_MULTIPLAYER_NEEDS_ACTION_SYNC_SIGNAL.set(false);
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.connect.mockClear();
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.disconnect.mockClear();
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.leaveGame.mockClear();
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.seatGame.mockClear();
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.setGameId.mockClear();
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.startGame.mockClear();
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.betAction.mockClear();
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.syncGame.mockClear();

    await TestBed.configureTestingModule({
      imports: [MinPokerGameComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: ActivatedRoute, useValue: ACTIVATED_ROUTE_MOCK },
        { provide: Router, useValue: ROUTER_MOCK },
        { provide: MinPokerMultiplayerService, useValue: MINPOKER_MULTIPLAYER_SERVICE_MOCK },
        { provide: RoutingService, useValue: ROUTING_SERVICE_MOCK },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MinPokerGameComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('sets the route game id without joining before the participant chooses a name', () => {
    expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.setGameId).toHaveBeenCalledWith('game-id-1');
    expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.connect).not.toHaveBeenCalled();
  });

  it('opens games selected from my games directly in creator management mode', () => {
    fixture.destroy();
    ROUTER_MOCK.getCurrentNavigation.mockReturnValue({
      extras: { state: { minPokerManagerOnly: true } },
    });
    fixture = TestBed.createComponent(MinPokerGameComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.connect).toHaveBeenCalledWith('', true);
    expect(component.isJoinDialogOpen()).toBe(false);
  });

  it('uses the persisted router state when the current navigation is no longer available', () => {
    fixture.destroy();
    globalThis.history.replaceState({ minPokerManagerOnly: true }, '');
    fixture = TestBed.createComponent(MinPokerGameComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.connect).toHaveBeenCalledWith('', true);
    expect(component.isJoinDialogOpen()).toBe(false);
  });

  it('connects after the participant submits a valid name', () => {
    component.joinName.setValue('Alice');

    component.joinGame();

    expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.connect).toHaveBeenCalledWith('Alice');
    expect(component.isJoinDialogOpen()).toBe(false);
  });

  it('lets an owner open the participant join dialog from management mode', () => {
    const game = new MinPokerGameVm();
    game.isOwner = true;
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    const joinButton = fixture.debugElement
      .queryAll(By.css('button'))
      .find((button) => button.nativeElement.textContent.includes('Als Spieler teilnehmen'));
    expect(joinButton).toBeTruthy();

    joinButton?.triggerEventHandler('click');

    expect(component.isJoinDialogOpen()).toBe(true);
  });

  it('always exposes exactly six seats, including when the game snapshot is empty', () => {
    expect(component.opponents()).toHaveLength(6);
    expect(component.opponents()).toEqual([null, null, null, null, null, null]);
    expect(fixture.nativeElement.querySelectorAll('[aria-label^="Freien Platz"]').length).toBe(6);
  });

  it('renders hole, community, and dealer-draw cards with the shared playing-card component', () => {
    const game = new MinPokerGameVm();
    game.dealerDraw = [{ participantId: 'player-1', seat: 0, card: 'Qs', round: 1, isDealer: true }];
    game.hand = ['Ah', 'Ks'];
    game.handId = 'hand-id-1';
    game.board = ['2c', '3d', '4h'];
    game.bettingStreet = MinPokerBettingStreet.Flop;
    game.pot = 25;
    game.isObserver = false;
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    const cards: string[] = fixture.debugElement
      .queryAll(By.directive(PlayingCardComponent))
      .map((card) => card.componentInstance.card());

    expect(cards).toEqual(['Qs', 'Ah', 'Ks', '2c', '3d', '4h']);
    expect(fixture.nativeElement.textContent).not.toContain('Ah Ks');
    expect(fixture.nativeElement.textContent).not.toContain('2c 3d 4h');
    expect(fixture.nativeElement.textContent).toContain('Pot 25 · flop');
  });

  it('shows only public flop cards to observers', () => {
    const game = new MinPokerGameVm();
    game.handId = 'hand-id-1';
    game.hand = ['Ah', 'Ks'];
    game.board = ['2c', '3d', '4h'];
    game.bettingStreet = MinPokerBettingStreet.Flop;
    game.pot = 30;
    game.isObserver = true;
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    expect(
      fixture.debugElement.queryAll(By.directive(PlayingCardComponent)).map((card) => card.componentInstance.card()),
    ).toEqual(['2c', '3d', '4h']);
    expect(fixture.nativeElement.textContent).not.toContain('Deine Handkarten');
    expect(fixture.nativeElement.textContent).toContain('Pot 30 · flop');
  });

  it('renders the turn card, current player, phase, and authorized actions', () => {
    const game = new MinPokerGameVm();
    game.status = MinPokerGameStatus.Active;
    game.handId = 'hand-id-1';
    game.board = ['2c', '3d', '4h', '5s'];
    game.bettingStreet = MinPokerBettingStreet.Turn;
    game.currentTurnSeat = 1;
    game.pot = 30;
    game.isObserver = false;
    game.legalActions = [MinPokerBetAction.Fold, MinPokerBetAction.Check];
    game.seats = [
      {
        id: 'player-1',
        name: 'Alice',
        seat: 0,
        stack: 990,
        allIn: false,
        folded: false,
        bet: 0,
        handContribution: 10,
        connected: true,
      },
      {
        id: 'player-2',
        name: 'Bob',
        seat: 1,
        stack: 990,
        allIn: false,
        folded: false,
        bet: 0,
        handContribution: 10,
        connected: true,
      },
      null,
      null,
      null,
      null,
    ];
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    expect(
      fixture.debugElement.queryAll(By.directive(PlayingCardComponent)).map((card) => card.componentInstance.card()),
    ).toEqual(['2c', '3d', '4h', '5s']);
    expect(fixture.nativeElement.textContent).toContain('Pot 30 · turn');
    expect(fixture.nativeElement.textContent).toContain('Am Zug');
    expect(fixture.nativeElement.textContent).toContain('Fold');
    expect(fixture.nativeElement.textContent).toContain('Check');
    expect(fixture.nativeElement.textContent).not.toContain('Call');
  });

  it('renders the fifth community card and river phase', () => {
    const game = new MinPokerGameVm();
    game.status = MinPokerGameStatus.Active;
    game.handId = 'hand-id-1';
    game.board = ['2c', '3d', '4h', '5s', '6c'];
    game.bettingStreet = MinPokerBettingStreet.River;
    game.pot = 30;
    game.legalActions = [MinPokerBetAction.Fold, MinPokerBetAction.Check];
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    expect(
      fixture.debugElement.queryAll(By.directive(PlayingCardComponent)).map((card) => card.componentInstance.card()),
    ).toEqual(['2c', '3d', '4h', '5s', '6c']);
    expect(fixture.nativeElement.textContent).toContain('Pot 30 · river');
    expect(fixture.nativeElement.textContent).toContain('Fold');
    expect(fixture.nativeElement.textContent).toContain('Check');
  });

  it('renders a completed showdown without leaving poker actions available', () => {
    const game = new MinPokerGameVm();
    game.status = MinPokerGameStatus.Active;
    game.handId = 'hand-id-1';
    game.board = ['2c', '3d', '4h', '5s', '6c'];
    game.bettingStreet = MinPokerBettingStreet.Complete;
    game.revealedHands = [{ participantId: 'player-1', name: 'Alice', cards: ['Ah', 'Ks'] }];
    game.legalActions = [];
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Pot 0 · complete');
    expect(fixture.nativeElement.textContent).toContain('Aufgedeckte Hände');
    expect(fixture.nativeElement.textContent).not.toMatch(/Fold|Check|Call|Raise/);
    expect(fixture.nativeElement.querySelector('[aria-label="Pokeraktionen"]')).toBeNull();
  });

  it('does not reveal folded hands or show actions after a river fold wins the hand', () => {
    const game = new MinPokerGameVm();
    game.status = MinPokerGameStatus.Active;
    game.handId = 'hand-id-1';
    game.handWinnerId = 'player-2';
    game.board = ['2c', '3d', '4h', '5s', '6c'];
    game.bettingStreet = MinPokerBettingStreet.Complete;
    game.legalActions = [];
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    expect(
      fixture.debugElement.queryAll(By.directive(PlayingCardComponent)).map((card) => card.componentInstance.card()),
    ).toEqual(game.board);
    expect(fixture.nativeElement.textContent).not.toContain('Aufgedeckte Hände');
    expect(fixture.nativeElement.querySelector('[aria-label="Pokeraktionen"]')).toBeNull();
  });

  it('shows the timed all-in runout and reveals eligible hands after settlement', () => {
    const game = new MinPokerGameVm();
    game.status = MinPokerGameStatus.Active;
    game.bettingStreet = MinPokerBettingStreet.Runout;
    game.handId = 'hand-id-1';
    game.runoutRemainingMs = 1000;
    game.updatedAtMs = Date.now();
    game.revealedHands = [{ participantId: 'player-1', name: 'Alice', cards: ['Ah', 'Ks'] }];
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('All-in-Runout');
    expect(fixture.nativeElement.textContent).toContain('nächste Karten in 1 s');
    expect(fixture.nativeElement.textContent).toContain('Aufgedeckte Hände');
    expect(
      fixture.debugElement.queryAll(By.directive(PlayingCardComponent)).map((card) => card.componentInstance.card()),
    ).toEqual(['Ah', 'Ks']);
    expect(fixture.nativeElement.textContent).not.toContain('Fold');
    expect(fixture.nativeElement.textContent).not.toContain('Check');
  });

  it('displays the seated participants as text and no avatar or poker controls', () => {
    const game = new MinPokerGameVm();
    game.seats = [
      {
        id: 'player-1',
        name: 'Alice',
        seat: 0,
        stack: 200,
        connected: true,
        allIn: false,
        bet: 0,
        folded: false,
        handContribution: 0,
      },
      null,
      null,
      null,
      null,
      null,
    ];
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent as string;
    expect(content).toContain('Platz 1: Alice');
    expect(content).not.toMatch(/Avatar|Fold|Raise|Pause|Fortsetzen/);
    expect(fixture.nativeElement.querySelector('[src*="avatars"]')).toBeNull();
  });

  it('shows only server-authorized poker actions and submits the entered total bet', () => {
    const game = new MinPokerGameVm();
    game.status = MinPokerGameStatus.Active;
    game.gameId = 'game-id-1';
    game.handId = 'hand-id-1';
    game.turnId = 4;
    game.currentBet = 100;
    game.callAmount = 60;
    game.minRaiseTo = 200;
    game.maxBet = 500;
    game.legalActions = [MinPokerBetAction.Fold, MinPokerBetAction.Call, MinPokerBetAction.Raise];
    MINPOKER_MULTIPLAYER_PLAYER_ID_SIGNAL.set('player-1');
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Call 60');
    expect(fixture.nativeElement.textContent).toContain('Raise');
    expect(fixture.nativeElement.textContent).toContain('Fold');
    expect(fixture.nativeElement.textContent).not.toContain('Check');
    expect(component.isBetAmountAllowed(MinPokerBetAction.Raise)).toBe(false);

    component.betAmountInput.setValue(250);
    expect(component.isBetAmountAllowed(MinPokerBetAction.Raise)).toBe(true);
    component.submitBetAction(MinPokerBetAction.Raise);

    expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.betAction).toHaveBeenCalledWith(MinPokerBetAction.Raise, 250);
  });

  it('requires manual state synchronization after an action with an unknown outcome', () => {
    MINPOKER_MULTIPLAYER_NEEDS_ACTION_SYNC_SIGNAL.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Zustand manuell synchronisieren');
    component.syncActionState();

    expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.syncGame).toHaveBeenCalledOnce();
  });

  it('shows removal, ban, and unban actions only to the owner', () => {
    const game = new MinPokerGameVm();
    game.isOwner = true;
    game.seats = [
      {
        id: 'participant-1',
        name: 'Alice',
        seat: 0,
        stack: 200,
        connected: true,
        allIn: false,
        bet: 0,
        folded: false,
        handContribution: 0,
      },
      null,
      null,
      null,
      null,
      null,
    ];
    game.observers = [{ id: 'observer-1', name: 'Bob', connected: false }];
    game.bannedParticipants = [{ id: 'banned-1', name: 'Charlie' }];
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    const content = fixture.nativeElement.textContent as string;
    expect(content.match(/Entfernen/g)).toHaveLength(2);
    expect(content.match(/Sperren/g)).toHaveLength(2);
    expect(content).toContain('Sperre aufheben');

    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(new MinPokerGameVm());
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).not.toMatch(/Entfernen|Sperren|Sperre aufheben/);
  });

  it('does not expose start controls for non-waiting games', () => {
    const game = new MinPokerGameVm();
    game.status = MinPokerGameStatus.Active;
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Turnier aktiv');
    expect(fixture.nativeElement.textContent).not.toContain('Turnier starten');
    expect(fixture.nativeElement.textContent).not.toMatch(/Fold|Call|Raise|Pause|Fortsetzen/);
  });

  it('offers start only to an owner when two seated players are connected', () => {
    const game = new MinPokerGameVm();
    game.isOwner = true;
    game.seats = [
      {
        id: 'p1',
        name: 'Alice',
        seat: 0,
        stack: 0,
        connected: true,
        allIn: false,
        bet: 0,
        folded: false,
        handContribution: 0,
      },
      {
        id: 'p2',
        name: 'Bob',
        seat: 1,
        stack: 0,
        connected: true,
        allIn: false,
        bet: 0,
        folded: false,
        handContribution: 0,
      },
    ];
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Turnier starten');
    component.startGame();
    expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.startGame).toHaveBeenCalledOnce();

    game.seats[1]!.connected = false;
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set({ ...game });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Turnier starten');
  });

  it('opens the seat dialog only for an available seat while observing', () => {
    component.openSeatDialog(2);
    expect(component.isSeatDialogOpen()).toBe(true);
    expect(component.selectedSeatIndex()).toBe(2);
    expect(fixture.nativeElement.textContent).not.toContain('Avatar');

    component.closeSeatDialog();
    component.openSeatDialog(6);
    expect(component.isSeatDialogOpen()).toBe(false);
  });

  it('allows an owner to select a seat when participating as an observer', () => {
    const game = new MinPokerGameVm();
    game.isOwner = true;
    game.isObserver = true;
    MINPOKER_MULTIPLAYER_PLAYER_ID_SIGNAL.set('owner-participant');
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(game);
    fixture.detectChanges();

    component.openSeatDialog(2);

    expect(component.isSeatDialogOpen()).toBe(true);

    component.closeSeatDialog();
    const managerGame = new MinPokerGameVm();
    managerGame.isOwner = true;
    managerGame.isObserver = false;
    MINPOKER_MULTIPLAYER_GAME_SIGNAL.set(managerGame);
    fixture.detectChanges();
    component.openSeatDialog(2);

    expect(component.isSeatDialogOpen()).toBe(false);
  });

  it('submits only the selected seat after the participant joined', () => {
    component.openSeatDialog(2);

    component.seatGame();

    expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.seatGame).toHaveBeenCalledWith(2);
    expect(component.isSeatDialogOpen()).toBe(false);
  });

  it.each(['   ', 'A'.repeat(65), 'Name🙂', '東京'])('rejects invalid names: %s', (name: string) => {
    component.joinName.setValue(name);

    component.joinGame();

    expect(MINPOKER_MULTIPLAYER_SERVICE_MOCK.connect).not.toHaveBeenCalled();
    expect(component.isJoinDialogOpen()).toBe(true);
  });

  it('shows join errors accessibly', () => {
    MINPOKER_MULTIPLAYER_ERROR_MESSAGE_SIGNAL.set('Diese Partie ist nicht verfügbar.');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Diese Partie ist nicht verfügbar.',
    );
  });

  it('disconnects on destroy', () => {
    const callOrder: string[] = [];
    MINPOKER_MULTIPLAYER_SERVICE_MOCK.disconnect.mockImplementation(() => callOrder.push('disconnect'));
    component.joinName.setValue('Alice');
    component.joinGame();

    component.ngOnDestroy();

    expect(callOrder).toEqual(['disconnect']);
  });
});
