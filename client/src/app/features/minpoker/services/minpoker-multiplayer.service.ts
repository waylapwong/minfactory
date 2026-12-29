import { Injectable, Signal, WritableSignal, computed, signal } from '@angular/core';
import { AuthenticationService } from '../../../core/authentication/services/authentication.service';
import { LoggerService } from '../../../core/logging/services/logger.service';
import { SocketAuthenticationService } from '../../../core/socket/services/socket-authentication.service';
import { MinPokerDomainMapper } from '../mapper/minpoker-domain.mapper';
import { MinPokerEventMapper } from '../mapper/minpoker-event.mapper';
import { MinPokerMatchJoinCommand } from '../models/commands/minpoker-match-join.command';
import { MinPokerMatchBetActionCommand } from '../models/commands/minpoker-match-bet-action.command';
import { MinPokerMatchLeaveCommand } from '../models/commands/minpoker-match-leave.command';
import { MinPokerMatchManageParticipantCommand } from '../models/commands/minpoker-match-manage-participant.command';
import { MinPokerMatchPauseCommand } from '../models/commands/minpoker-match-pause.command';
import { MinPokerMatchResumeCommand } from '../models/commands/minpoker-match-resume.command';
import { MinPokerMatchSeatCommand } from '../models/commands/minpoker-match-seat.command';
import { MinPokerMatchStartCommand } from '../models/commands/minpoker-match-start.command';
import { MinPokerMatchSyncCommand } from '../models/commands/minpoker-match-sync.command';
import { MinPokerMatch } from '../models/domains/minpoker-match';
import { MinPokerMatchCommand } from '../models/enums/minpoker-match-command.enum';
import { MinPokerBetAction } from '../models/enums/minpoker-bet-action.enum';
import { MinPokerParticipantAction } from '../models/enums/minpoker-participant-action.enum';
import { MinPokerMatchEvent } from '../models/enums/minpoker-match-event.enum';
import { MinPokerMatchConnectedEvent } from '../models/events/minpoker-match-connected.event';
import { MinPokerMatchHandDealtEvent } from '../models/events/minpoker-match-hand-dealt.event';
import { MinPokerMatchUnavailableEvent } from '../models/events/minpoker-match-unavailable.event';
import { MinPokerMatchUpdatedEvent } from '../models/events/minpoker-match-updated.event';
import { MinPokerGameVm } from '../models/viewmodels/minpoker-game.vm';
import { MinPokerSocketRepository } from '../repositories/minpoker-socket.repository';
import { MinPokerGuestSessionRepository } from '../repositories/minpoker-guest-session.repository';

@Injectable({
  providedIn: 'root',
})
export class MinPokerMultiplayerService {
  public readonly game: Signal<MinPokerGameVm> = computed(() =>
    MinPokerDomainMapper.domainToGameViewModel(this.cachedMatch()),
  );
  public readonly playerId: Signal<string> = computed(() => this.cachedPlayerId());

  private readonly cachedMatch: WritableSignal<MinPokerMatch> = signal(new MinPokerMatch());
  private readonly cachedPlayerId: WritableSignal<string> = signal('');
  private readonly cachedErrorMessage: WritableSignal<string> = signal('');
  private readonly cachedStatusMessage: WritableSignal<string> = signal('');
  private readonly cachedActionPending: WritableSignal<boolean> = signal(false);
  private readonly cachedNeedsActionSync: WritableSignal<boolean> = signal(false);
  private participantName: string = '';
  private managerOnly: boolean = false;
  private connectionEstablished: boolean = false;

  public readonly errorMessage: Signal<string> = computed(() => this.cachedErrorMessage());
  public readonly statusMessage: Signal<string> = computed(() => this.cachedStatusMessage());
  public readonly actionPending: Signal<boolean> = computed(() => this.cachedActionPending());
  public readonly needsActionSync: Signal<boolean> = computed(() => this.cachedNeedsActionSync());
  private isSubscribed: boolean = false;
  private readonly logger: LoggerService = new LoggerService('MinPokerMultiplayerService');

  constructor(
    private readonly authenticationService: AuthenticationService,
    private readonly guestSessionRepository: MinPokerGuestSessionRepository,
    private readonly socketRepository: MinPokerSocketRepository,
    private readonly socketAuthenticationService: SocketAuthenticationService,
  ) {}

  public async connect(participantName: string = '', managerOnly: boolean = false): Promise<void> {
    this.logger.debug(`START connect()`);
    try {
      this.participantName = participantName;
      this.managerOnly = managerOnly;
      if (!(await this.authenticationService.getIdToken())) {
        await this.guestSessionRepository.ensureSession();
      }
      this.subscribeToEvents();
      if (this.connectionEstablished) {
        this.onMatchConnectedEvent({});
        return;
      }
      await this.socketAuthenticationService.connect(this.socketRepository, false);
    } catch (error: unknown) {
      this.logger.error(
        `Unable to prepare MinPoker session: ${error instanceof Error ? error.message : String(error)}`,
      );
      this.cachedErrorMessage.set('Die Sitzung konnte nicht sicher vorbereitet werden. Bitte versuche es erneut.');
    } finally {
      this.logger.debug(`END connect(...)`);
    }
  }

  public disconnect(): void {
    this.logger.debug(`START disconnect()`);
    this.connectionEstablished = false;
    this.unsubscribeFromEvents();
    this.socketAuthenticationService.disconnect(this.socketRepository);
    this.logger.debug(`END disconnect(...)`);
  }

  public async leaveGame(): Promise<boolean> {
    this.logger.debug(`START leaveGame()`);
    if (!this.cachedPlayerId() || !this.cachedMatch().id) {
      return true;
    }

    const command: MinPokerMatchLeaveCommand = new MinPokerMatchLeaveCommand();
    command.matchId = this.cachedMatch().id;
    const outcome = await this.socketRepository.sendCommand(MinPokerMatchCommand.Leave, command);
    this.logger.debug(`Outgoing Command: ${MinPokerMatchCommand.Leave}`);
    this.logger.debug(`END leaveGame(...)`);
    if (outcome.status === 'success') {
      this.cachedPlayerId.set('');
      return true;
    }

    this.cachedStatusMessage.set(
      'Das Verlassen wurde nicht bestätigt. Bitte prüfe die Verbindung und versuche es erneut.',
    );
    return false;
  }

  public seatGame(seat: number): void {
    this.logger.debug(`START seatGame(seat: ${seat})`);
    if (!this.cachedMatch().id || !this.cachedPlayerId()) {
      this.logger.debug(`END seatGame(...)`);
      return;
    }

    const command: MinPokerMatchSeatCommand = new MinPokerMatchSeatCommand();
    command.matchId = this.cachedMatch().id;
    command.seat = seat;
    this.sendCommand(MinPokerMatchCommand.Seat, command);
    this.logger.debug(`Outgoing Command: ${MinPokerMatchCommand.Seat}`);
    this.logger.debug(`END seatGame(...)`);
  }

  public manageParticipant(participantId: string, action: MinPokerParticipantAction): void {
    if (!this.cachedMatch().id || !this.game().isOwner) {
      return;
    }

    const command: MinPokerMatchManageParticipantCommand = new MinPokerMatchManageParticipantCommand();
    command.action = action;
    command.matchId = this.cachedMatch().id;
    command.participantId = participantId;
    this.sendCommand(MinPokerMatchCommand.ManageParticipant, command);
  }

  public syncGame(): void {
    if (!this.cachedMatch().id) {
      return;
    }

    const command: MinPokerMatchSyncCommand = new MinPokerMatchSyncCommand();
    command.matchId = this.cachedMatch().id;
    this.sendCommand(MinPokerMatchCommand.Sync, command);
  }

  public betAction(action: MinPokerBetAction, totalBet: number = 0): void {
    const game: MinPokerGameVm = this.game();
    if (
      !game.handId ||
      !this.cachedPlayerId() ||
      !game.legalActions.includes(action) ||
      this.cachedActionPending() ||
      this.cachedNeedsActionSync()
    ) {
      return;
    }

    const command: MinPokerMatchBetActionCommand = new MinPokerMatchBetActionCommand();
    command.action = action;
    command.handId = game.handId;
    command.matchId = game.gameId;
    command.totalBet = totalBet;
    command.turnId = game.turnId;
    this.cachedActionPending.set(true);
    this.cachedStatusMessage.set('');
    this.sendCommand(MinPokerMatchCommand.BetAction, command);
  }

  public startGame(): void {
    if (!this.cachedMatch().id || !this.game().isOwner) {
      return;
    }

    const command: MinPokerMatchStartCommand = new MinPokerMatchStartCommand();
    command.matchId = this.cachedMatch().id;
    this.sendCommand(MinPokerMatchCommand.Start, command);
  }

  public pauseGame(): void {
    if (!this.cachedMatch().id || !this.game().isOwner) {
      return;
    }

    const command: MinPokerMatchPauseCommand = new MinPokerMatchPauseCommand();
    command.matchId = this.cachedMatch().id;
    this.sendCommand(MinPokerMatchCommand.Pause, command);
  }

  public resumeGame(): void {
    if (!this.cachedMatch().id || !this.game().isOwner) {
      return;
    }

    const command: MinPokerMatchResumeCommand = new MinPokerMatchResumeCommand();
    command.matchId = this.cachedMatch().id;
    this.sendCommand(MinPokerMatchCommand.Resume, command);
  }

  public setGameId(id: string): void {
    this.logger.debug(`START setGameId(id: ${id})`);
    this.cachedErrorMessage.set('');
    if (this.cachedMatch().id === id) {
      this.logger.debug(`END setGameId(...)`);
      return;
    }
    const newMatch: MinPokerMatch = new MinPokerMatch();
    newMatch.id = id;
    this.cachedMatch.set(newMatch);
    this.cachedPlayerId.set('');
    this.cachedStatusMessage.set('');
    this.cachedActionPending.set(false);
    this.cachedNeedsActionSync.set(false);
    this.logger.debug(`END setGameId(...)`);
  }

  private joinGame(): void {
    this.logger.debug(`START joinGame()`);
    const command: MinPokerMatchJoinCommand = new MinPokerMatchJoinCommand();
    command.matchId = this.cachedMatch().id;
    command.playerName = this.participantName;
    this.sendCommand(MinPokerMatchCommand.Join, command);
    this.logger.debug(`Outgoing Command: ${MinPokerMatchCommand.Join}`);
    this.logger.debug(`END joinGame(...)`);
  }

  private readonly onMatchConnectedEvent = (event: MinPokerMatchConnectedEvent): void => {
    this.logger.debug(`START onMatchConnectedEvent(event: ${JSON.stringify(event)})`);
    this.logger.debug('Incoming Event: Connected');
    this.connectionEstablished = true;
    if (this.managerOnly) {
      this.syncGame();
    } else {
      this.joinGame();
    }
    this.logger.debug(`END onMatchConnectedEvent(...)`);
  };

  private readonly onMatchHandDealtEvent = (event: MinPokerMatchHandDealtEvent): void => {
    this.logger.debug('START onMatchHandDealtEvent()');
    this.logger.debug('Incoming Event: HandDealt');
    const newMatch: MinPokerMatch = new MinPokerMatch(this.cachedMatch());
    newMatch.hand = [...event.hand];
    this.cachedMatch.set(newMatch);
    this.logger.debug(`END onMatchHandDealtEvent(...)`);
  };

  private readonly onMatchUnavailableEvent = (event: MinPokerMatchUnavailableEvent): void => {
    if (event.matchId !== this.cachedMatch().id) {
      return;
    }

    this.cachedErrorMessage.set(
      'Diese Partie ist nicht mehr verfügbar. Du kannst zur öffentlichen Übersicht zurückkehren.',
    );
  };

  private readonly onMatchUpdatedEvent = (event: MinPokerMatchUpdatedEvent): void => {
    this.logger.debug('START onMatchUpdatedEvent()');
    this.logger.debug('Incoming Event: Updated');
    const updatedMatch: MinPokerMatch = MinPokerEventMapper.toDomain(event);
    if (event.matchId === this.cachedMatch().id) {
      this.cachedPlayerId.set(event.ownParticipantId ?? '');
      this.cachedErrorMessage.set('');
    }
    this.cachedMatch.set(updatedMatch);
    this.logger.debug(`END onMatchUpdatedEvent(...)`);
  };

  private sendCommand(event: MinPokerMatchCommand, command: object): void {
    void this.socketRepository.sendCommand(event, command).then((outcome) => {
      if (outcome.status !== 'success') {
        const code: string = 'code' in outcome ? ` (${outcome.code})` : '';
        const reason: string = 'reason' in outcome ? `: ${outcome.reason}` : '';
        this.logger.warn(`Command ${event} ended with ${outcome.status}${code}${reason} [${outcome.correlationId}]`);
        if (event === MinPokerMatchCommand.Join) {
          if (outcome.status === 'unknown' && 'code' in outcome && outcome.code === 'CONFLICT') {
            this.cachedErrorMessage.set('');
            this.cachedStatusMessage.set(
              'Der Beitritt ist wegen eines Konflikts fehlgeschlagen. Prüfe, ob du bereits an einer anderen Partie teilnimmst oder in dieser Partie gesperrt bist. Die Erstellerverwaltung bleibt verfügbar.',
            );
          } else {
            this.cachedErrorMessage.set(
              outcome.status === 'rejected'
                ? 'Diese Partie ist nicht verfügbar. Sie wurde möglicherweise gelöscht.'
                : 'Die Partie konnte nicht geladen werden. Bitte versuche es erneut.',
            );
          }
        } else if (event === MinPokerMatchCommand.Seat) {
          this.cachedStatusMessage.set(
            outcome.status === 'rejected'
              ? 'Der Sitz ist nicht mehr verfügbar. Du bist weiterhin Zuschauer.'
              : 'Der Sitz konnte nicht sicher belegt werden. Prüfe den Verbindungsstatus.',
          );
        } else if (event === MinPokerMatchCommand.ManageParticipant) {
          this.cachedStatusMessage.set(
            outcome.status === 'rejected'
              ? 'Die Teilnehmeraktion wurde abgelehnt. Der Lobbyzustand wurde nicht geändert.'
              : 'Der Ausgang der Teilnehmeraktion ist unklar. Prüfe den Lobbyzustand.',
          );
        } else if (event === MinPokerMatchCommand.Sync) {
          this.cachedErrorMessage.set(
            outcome.status === 'rejected'
              ? 'Nur der Ersteller kann diese Lobby verwalten.'
              : 'Die Lobby konnte nicht sicher geladen werden. Bitte prüfe die Verbindung.',
          );
        } else if (event === MinPokerMatchCommand.Start) {
          this.cachedStatusMessage.set(
            outcome.status === 'rejected'
              ? 'Der Turnierstart wurde abgelehnt. Prüfe Startberechtigung und verbundene Sitzplätze.'
              : 'Der Turnierstart wurde nicht bestätigt. Bitte synchronisiere den Zustand.',
          );
        } else if (event === MinPokerMatchCommand.Pause || event === MinPokerMatchCommand.Resume) {
          this.cachedStatusMessage.set(
            outcome.status === 'rejected'
              ? 'Die Turniersteuerung wurde abgelehnt.'
              : 'Die Turniersteuerung wurde nicht bestätigt. Bitte synchronisiere den Zustand.',
          );
        } else if (event === MinPokerMatchCommand.BetAction) {
          this.cachedActionPending.set(false);
          if (outcome.status === 'unknown') {
            this.cachedNeedsActionSync.set(true);
          }
          this.cachedStatusMessage.set(
            outcome.status === 'rejected'
              ? 'Die Pokeraktion wurde abgelehnt. Prüfe den aktuellen Zug.'
              : 'Der Ausgang der Pokeraktion ist unklar. Synchronisiere den Zustand manuell.',
          );
        }
      } else if (event === MinPokerMatchCommand.Seat) {
        this.cachedStatusMessage.set('Der Sitzplatz wurde verbindlich belegt.');
      } else if (event === MinPokerMatchCommand.Start) {
        this.cachedStatusMessage.set('');
      } else if (event === MinPokerMatchCommand.BetAction) {
        this.cachedActionPending.set(false);
        this.cachedStatusMessage.set('');
      } else if (event === MinPokerMatchCommand.Sync) {
        this.cachedNeedsActionSync.set(false);
      }
    });
  }

  private subscribeToEvents(): void {
    this.logger.debug(`START subscribeToEvents()`);
    if (this.isSubscribed) {
      this.logger.debug(`END subscribeToEvents(...)`);
      return;
    }
    this.socketRepository.on(MinPokerMatchEvent.Connected, this.onMatchConnectedEvent);
    this.socketRepository.on(MinPokerMatchEvent.HandDealt, this.onMatchHandDealtEvent);
    this.socketRepository.on(MinPokerMatchEvent.Unavailable, this.onMatchUnavailableEvent);
    this.socketRepository.on(MinPokerMatchEvent.Updated, this.onMatchUpdatedEvent);
    this.isSubscribed = true;
    this.logger.debug(`END subscribeToEvents(...)`);
  }

  private unsubscribeFromEvents(): void {
    this.logger.debug(`START unsubscribeFromEvents()`);
    if (!this.isSubscribed) {
      this.logger.debug(`END unsubscribeFromEvents(...)`);
      return;
    }
    this.socketRepository.off(MinPokerMatchEvent.Connected, this.onMatchConnectedEvent);
    this.socketRepository.off(MinPokerMatchEvent.HandDealt, this.onMatchHandDealtEvent);
    this.socketRepository.off(MinPokerMatchEvent.Unavailable, this.onMatchUnavailableEvent);
    this.socketRepository.off(MinPokerMatchEvent.Updated, this.onMatchUpdatedEvent);
    this.isSubscribed = false;
    this.logger.debug(`END unsubscribeFromEvents(...)`);
  }
}
