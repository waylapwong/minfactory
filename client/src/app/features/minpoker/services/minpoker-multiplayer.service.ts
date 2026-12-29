import { Injectable, Signal, WritableSignal, computed, signal } from '@angular/core';
import { LoggerService } from '../../../core/logging/services/logger.service';
import { SocketAuthenticationService } from '../../../core/socket/services/socket-authentication.service';
import { MinPokerDomainMapper } from '../mapper/minpoker-domain.mapper';
import { MinPokerEventMapper } from '../mapper/minpoker-event.mapper';
import { MinPokerMatchJoinCommand } from '../models/commands/minpoker-match-join.command';
import { MinPokerMatchLeaveCommand } from '../models/commands/minpoker-match-leave.command';
import { MinPokerMatchPauseCommand } from '../models/commands/minpoker-match-pause.command';
import { MinPokerMatchResumeCommand } from '../models/commands/minpoker-match-resume.command';
import { MinPokerMatchSeatCommand } from '../models/commands/minpoker-match-seat.command';
import { MinPokerMatch } from '../models/domains/minpoker-match';
import { MinPokerMatchCommand } from '../models/enums/minpoker-match-command.enum';
import { MinPokerMatchEvent } from '../models/enums/minpoker-match-event.enum';
import { MinPokerMatchConnectedEvent } from '../models/events/minpoker-match-connected.event';
import { MinPokerMatchHandDealtEvent } from '../models/events/minpoker-match-hand-dealt.event';
import { MinPokerMatchUnavailableEvent } from '../models/events/minpoker-match-unavailable.event';
import { MinPokerMatchUpdatedEvent } from '../models/events/minpoker-match-updated.event';
import { MinPokerGameVm } from '../models/viewmodels/minpoker-game.vm';
import { MinPokerSocketRepository } from '../repositories/minpoker-socket.repository';

@Injectable({
  providedIn: 'root',
})
export class MinPokerMultiplayerService {
  public readonly game: Signal<MinPokerGameVm> = computed(() =>
    MinPokerDomainMapper.domainToGameViewModel(this.cachedMatch(), this.cachedPlayerId()),
  );
  public readonly playerId: Signal<string> = computed(() => this.cachedPlayerId());

  private readonly cachedMatch: WritableSignal<MinPokerMatch> = signal(new MinPokerMatch());
  private readonly cachedPlayerId: WritableSignal<string> = signal('');
  private readonly cachedErrorMessage: WritableSignal<string> = signal('');

  public readonly errorMessage: Signal<string> = computed(() => this.cachedErrorMessage());
  private isSubscribed: boolean = false;
  private readonly logger: LoggerService = new LoggerService('MinPokerMultiplayerService');

  constructor(
    private readonly socketRepository: MinPokerSocketRepository,
    private readonly socketAuthenticationService: SocketAuthenticationService,
  ) {}

  public async connect(): Promise<void> {
    this.logger.debug(`START connect()`);
    try {
      this.subscribeToEvents();
      await this.socketAuthenticationService.connect(this.socketRepository, true);
    } finally {
      this.logger.debug(`END connect(...)`);
    }
  }

  public disconnect(): void {
    this.logger.debug(`START disconnect()`);
    this.unsubscribeFromEvents();
    this.socketAuthenticationService.disconnect(this.socketRepository);
    this.logger.debug(`END disconnect(...)`);
  }

  public leaveGame(): void {
    this.logger.debug(`START leaveGame()`);
    const command: MinPokerMatchLeaveCommand = new MinPokerMatchLeaveCommand();
    command.matchId = this.cachedMatch().id;
    command.playerId = this.cachedPlayerId();
    this.sendCommand(MinPokerMatchCommand.Leave, command);
    this.logger.debug(`Outgoing Command: ${MinPokerMatchCommand.Leave}`);
    this.logger.debug(`END leaveGame(...)`);
  }

  public pauseGame(): void {
    this.logger.debug(`START pauseGame()`);
    const command: MinPokerMatchPauseCommand = new MinPokerMatchPauseCommand();
    command.matchId = this.cachedMatch().id;
    command.playerId = this.cachedPlayerId();
    this.sendCommand(MinPokerMatchCommand.Pause, command);
    this.logger.debug(`Outgoing Command: ${MinPokerMatchCommand.Pause}`);
    this.logger.debug(`END pauseGame(...)`);
  }

  public resumeGame(): void {
    this.logger.debug(`START resumeGame()`);
    const command: MinPokerMatchResumeCommand = new MinPokerMatchResumeCommand();
    command.matchId = this.cachedMatch().id;
    command.playerId = this.cachedPlayerId();
    this.sendCommand(MinPokerMatchCommand.Resume, command);
    this.logger.debug(`Outgoing Command: ${MinPokerMatchCommand.Resume}`);
    this.logger.debug(`END resumeGame(...)`);
  }

  public seatGame(playerName: string, avatar: string, seat: number): void {
    this.logger.debug(`START seatGame(playerName: ${playerName}, avatar: ${avatar}, seat: ${seat})`);
    if (!this.cachedMatch().id || !this.cachedPlayerId()) {
      this.logger.debug(`END seatGame(...)`);
      return;
    }

    const command: MinPokerMatchSeatCommand = new MinPokerMatchSeatCommand();
    command.matchId = this.cachedMatch().id;
    command.playerId = this.cachedPlayerId();
    command.playerName = playerName;
    command.avatar = avatar;
    command.seat = seat;
    this.sendCommand(MinPokerMatchCommand.Seat, command);
    this.logger.debug(`Outgoing Command: ${MinPokerMatchCommand.Seat}`);
    this.logger.debug(`END seatGame(...)`);
  }

  public setGameId(id: string): void {
    this.logger.debug(`START setGameId(id: ${id})`);
    if (this.cachedMatch().id === id) {
      this.logger.debug(`END setGameId(...)`);
      return;
    }
    const newMatch: MinPokerMatch = new MinPokerMatch();
    newMatch.id = id;
    this.cachedMatch.set(newMatch);
    this.cachedErrorMessage.set('');
    this.logger.debug(`END setGameId(...)`);
  }

  private joinGame(): void {
    this.logger.debug(`START joinGame()`);
    const command: MinPokerMatchJoinCommand = new MinPokerMatchJoinCommand();
    command.matchId = this.cachedMatch().id;
    command.playerId = this.cachedPlayerId();
    this.sendCommand(MinPokerMatchCommand.Join, command);
    this.logger.debug(`Outgoing Command: ${MinPokerMatchCommand.Join}`);
    this.logger.debug(`END joinGame(...)`);
  }

  private readonly onMatchConnectedEvent = (event: MinPokerMatchConnectedEvent): void => {
    this.logger.debug(`START onMatchConnectedEvent(event: ${JSON.stringify(event)})`);
    this.logger.debug('Incoming Event: Connected');
    this.cachedPlayerId.set(event.playerId);
    this.joinGame();
    this.logger.debug(`END onMatchConnectedEvent(...)`);
  };

  private readonly onMatchHandDealtEvent = (event: MinPokerMatchHandDealtEvent): void => {
    this.logger.debug(`START onMatchHandDealtEvent(event: ${JSON.stringify(event)})`);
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
    this.logger.debug(`START onMatchUpdatedEvent(event: ${JSON.stringify(event)})`);
    this.logger.debug('Incoming Event: Updated');
    const updatedMatch: MinPokerMatch = MinPokerEventMapper.toDomain(event);
    if (event.matchId === this.cachedMatch().id) {
      updatedMatch.hand = this.cachedMatch().hand;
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
          this.cachedErrorMessage.set(
            outcome.status === 'rejected'
              ? 'Diese Partie ist nicht verfügbar. Sie wurde möglicherweise gelöscht.'
              : 'Die Partie konnte nicht geladen werden. Bitte versuche es erneut.',
          );
        }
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
