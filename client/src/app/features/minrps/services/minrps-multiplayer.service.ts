import { Injectable, Signal, WritableSignal, computed, signal } from '@angular/core';
import { MinRpsMove } from '../../../core/generated';
import { LoggerService } from '../../../core/logging/services/logger.service';
import { SocketAuthenticationService } from '../../../core/socket/services/socket-authentication.service';
import { MinRpsDomainMapper } from '../mapper/minrps-domain.mapper';
import { MinRpsPayloadMapper } from '../mapper/minrps-payload.mapper';
import { MinRpsGame } from '../models/domains/minrps-game';
import { MinRpsMatchCommand } from '../models/enums/minrps-match-command.enum';
import { MinRpsMatchEvent } from '../models/enums/minrps-match-event.enum';
import { MinRpsMatchConnectedPayload } from '../models/payloads/minrps-match-connected.payload';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload';
import { MinRpsMatchLeavePayload } from '../models/payloads/minrps-match-leave.payload';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload';
import { MinRpsMultiplayerViewModel } from '../models/viewmodels/minrps-multiplayer.viewmodel';
import { MinRpsSocketRepository } from '../repositories/minrps-socket.repository';

@Injectable({
  providedIn: 'root',
})
export class MinRpsMultiplayerService {
  public readonly game: Signal<MinRpsMultiplayerViewModel> = computed(() =>
    MinRpsDomainMapper.domainToMultiplayerViewModel(this.cachedGame(), this.cachedPlayerId()),
  );
  public readonly playerId: Signal<string> = computed(() => this.cachedPlayerId());

  private readonly cachedGame: WritableSignal<MinRpsGame> = signal(new MinRpsGame());
  private readonly cachedPlayerId: WritableSignal<string> = signal('');
  private readonly logger: LoggerService = new LoggerService('MinRpsMultiplayerService');

  private isSubscribed: boolean = false;

  constructor(
    private readonly socketRepository: MinRpsSocketRepository,
    private readonly socketAuthenticationService: SocketAuthenticationService,
  ) {}

  public async connect(): Promise<void> {
    this.subscribeToEvents();
    await this.socketAuthenticationService.connect(this.socketRepository, false);
  }

  public disconnect(): void {
    this.unsubscribeFromEvents();
    this.socketAuthenticationService.disconnect(this.socketRepository);
  }

  public leaveGame(): void {
    const command: MinRpsMatchLeavePayload = new MinRpsMatchLeavePayload();
    command.matchId = this.cachedGame().id;
    command.playerId = this.cachedPlayerId();
    this.sendCommand(MinRpsMatchCommand.Leave, command);
    this.logger.debug(`Outgoing Command: ${MinRpsMatchCommand.Leave}`);
  }

  public playGame(playerMove: MinRpsMove): void {
    const command: MinRpsMatchPlayPayload = new MinRpsMatchPlayPayload();
    // player 1
    if (this.cachedPlayerId() === this.cachedGame().player1.id) {
      // build command
      command.matchId = this.cachedGame().id;
      command.playerId = this.cachedGame().player1.id;
      command.playerMove = playerMove;
    }
    // player 2
    if (this.cachedPlayerId() === this.cachedGame().player2.id) {
      // build command
      command.matchId = this.cachedGame().id;
      command.playerId = this.cachedGame().player2.id;
      command.playerMove = playerMove;
    }
    // send command
    this.sendCommand(MinRpsMatchCommand.Play, command);
    this.logger.debug(`Outgoing Command: ${MinRpsMatchCommand.Play}`);
  }

  public seatGame(playerName: string, seat: 1 | 2): void {
    const command: MinRpsMatchSeatPayload = new MinRpsMatchSeatPayload();
    command.matchId = this.cachedGame().id;
    command.playerId = this.cachedPlayerId();
    command.playerName = playerName;
    command.seat = seat;
    this.sendCommand(MinRpsMatchCommand.Seat, command);
    this.logger.debug(`Outgoing Command: ${MinRpsMatchCommand.Seat}`);
  }

  public setGameId(id: string): void {
    const newGame: MinRpsGame = new MinRpsGame(this.cachedGame());
    newGame.id = id;
    this.cachedGame.set(newGame);
  }

  private joinGame(): void {
    const command: MinRpsMatchJoinPayload = new MinRpsMatchJoinPayload();
    command.matchId = this.cachedGame().id;
    command.playerId = this.cachedPlayerId();
    this.sendCommand(MinRpsMatchCommand.Join, command);
    this.logger.debug(`Outgoing Command: ${MinRpsMatchCommand.Join}`);
  }

  private readonly onMatchConnectedEvent = (event: MinRpsMatchConnectedPayload): void => {
    this.logger.debug('Incoming Event: Connected');
    this.cachedPlayerId.set(event.playerId);
    this.joinGame();
  };

  private readonly onMatchUpdatedEvent = (event: MinRpsMatchUpdatedPayload): void => {
    this.logger.debug('Incoming Event: Updated');
    this.cachedGame.set(MinRpsPayloadMapper.matchUpdatedPayloadToDomain(event));
  };

  private sendCommand(event: MinRpsMatchCommand, command: object): void {
    void this.socketRepository.sendCommand(event, command).then((outcome) => {
      if (outcome.status !== 'success') {
        const code: string = 'code' in outcome ? ` (${outcome.code})` : '';
        const reason: string = 'reason' in outcome ? `: ${outcome.reason}` : '';
        this.logger.warn(`Command ${event} ended with ${outcome.status}${code}${reason} [${outcome.correlationId}]`);
      }
    });
  }

  private subscribeToEvents(): void {
    if (this.isSubscribed) {
      return;
    }
    this.socketRepository.on(MinRpsMatchEvent.Connected, this.onMatchConnectedEvent);
    this.socketRepository.on(MinRpsMatchEvent.Updated, this.onMatchUpdatedEvent);
    this.isSubscribed = true;
  }

  private unsubscribeFromEvents(): void {
    if (!this.isSubscribed) {
      return;
    }
    this.socketRepository.off(MinRpsMatchEvent.Connected, this.onMatchConnectedEvent);
    this.socketRepository.off(MinRpsMatchEvent.Updated, this.onMatchUpdatedEvent);
    this.isSubscribed = false;
  }
}
