import { ForbiddenException, Injectable, OnModuleInit } from '@nestjs/common';
import { Socket } from 'socket.io';
import { MinFactoryAccountDeletionService } from '../../minfactory/services/minfactory-account-deletion.service.js';
import { MinFactoryUser } from '../../minfactory/models/domains/minfactory-user.js';
import { MinPokerDomainMapper } from '../mapper/minpoker-domain.mapper.js';
import { MinPokerEntityMapper } from '../mapper/minpoker-entity.mapper.js';
import { MinPokerJoinCommand } from '../models/commands/minpoker-join.command.js';
import { MinPokerLeaveCommand } from '../models/commands/minpoker-leave.command.js';
import { MinPokerPauseCommand } from '../models/commands/minpoker-pause.command.js';
import { MinPokerResumeCommand } from '../models/commands/minpoker-resume.command.js';
import { MinPokerSeatCommand } from '../models/commands/minpoker-seat.command.js';
import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerPlayer } from '../models/domains/minpoker-player.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';
import { MinPokerConnectedEvent } from '../models/events/minpoker-connected.event.js';
import { MinPokerDisconnectedEvent } from '../models/events/minpoker-disconnected.event.js';
import { MinPokerUpdatedEvent } from '../models/events/minpoker-updated.event.js';
import { MinPokerDeckRepository } from '../repositories/minpoker-deck.repository.js';
import { MinPokerGameRepository } from '../repositories/minpoker-game.repository.js';
import { MinPokerMatchRepository } from '../repositories/minpoker-match.repository.js';
import { MinPokerPlayerIdRepository } from '../repositories/minpoker-player-id.repository.js';
import { MinPokerRoomSystem } from '../systems/minpoker-room.system.js';
import { MinFactoryNameValidator } from '../../../shared/validators/minfactory-name.validator.js';

export interface MinPokerDisconnectResult {
  disconnectedEvent: MinPokerDisconnectedEvent;
  updatedEvent: MinPokerUpdatedEvent | null;
}

export interface MinPokerSeatResult {
  updatedEvent: MinPokerUpdatedEvent;
}

@Injectable()
export class MinPokerTournamentService {
  constructor(
    private readonly accountDeletionService: MinFactoryAccountDeletionService,
    private readonly deckRepository: MinPokerDeckRepository,
    private readonly gameRepository: MinPokerGameRepository,
    private readonly matchRepository: MinPokerMatchRepository,
    private readonly playerIdRepository: MinPokerPlayerIdRepository,
    private readonly roomSystem: MinPokerRoomSystem,
  ) {}

  public onModuleInit(): void {
    this.accountDeletionService.registerCleanup('minpoker', (userId: string, requestId: string) =>
      this.deleteUserResources(userId, requestId),
    );
  }

  public async deleteUserResources(userId: string, requestId: string): Promise<void> {
    const ownedGames: MinPokerGameEntity[] = await this.gameRepository.findAllByCreator(userId, requestId);
    const ownedGameIds: Set<string> = new Set<string>(ownedGames.map((game: MinPokerGameEntity) => game.id));

    for (const match of this.matchRepository.findAll()) {
      if (match.creatorId === userId) {
        ownedGameIds.add(match.id);
      }
    }

    for (const gameId of ownedGameIds) {
      await this.gameRepository.delete(gameId, requestId);
      this.matchRepository.delete(gameId);
      this.deckRepository.delete(gameId);
      this.roomSystem.removeRoom(gameId);
    }

    for (const match of this.matchRepository.findAll()) {
      if (match.creatorId === userId) {
        continue;
      }

      const changed: boolean =
        match.status === MinPokerGameStatus.Waiting
          ? match.isPlayer(userId) || match.isObserver(userId)
          : match.anonymizeParticipant(userId);
      if (!changed) {
        continue;
      }

      if (match.status === MinPokerGameStatus.Waiting) {
        match.removePlayer(userId);
        if (!match.hasParticipants()) {
          this.matchRepository.delete(match.id);
          this.deckRepository.delete(match.id);
          continue;
        }
      }

      this.matchRepository.save(match);
    }

    this.playerIdRepository.deleteByPlayerId(userId);
    this.roomSystem.disconnectPlayerById(userId);
  }

  public handleConnectionCommand(clientSocket: Socket, user: MinFactoryUser): MinPokerConnectedEvent {
    const userId: string = user.id;
    // BIND SOCKET ID TO USER ID
    clientSocket.data.playerId = userId;
    // SAVE SOCKET ID <-> USER ID MAPPING
    this.playerIdRepository.save(clientSocket.id, userId);
    // BUILD EVENT
    const event: MinPokerConnectedEvent = new MinPokerConnectedEvent();
    event.playerId = userId;
    // RETURN EVENT
    return event;
  }

  public handleDisconnectCommand(clientSocket: Socket): MinPokerDisconnectResult | null {
    // GET PLAYER ID & MATCH ID
    const playerId: string | null =
      this.playerIdRepository.findOne(clientSocket.id) ?? clientSocket.data?.playerId ?? null;
    const matchId: string | null = this.roomSystem.getPlayerRoomName(clientSocket);
    // REMOVE CLIENT SOCKET FROM ALL ROOMS
    this.roomSystem.removePlayerFromAllRooms(clientSocket);
    // RETURN NULL, IF PLAYER ID NOT FOUND
    if (!playerId) {
      return null;
    }
    // DELETE SOCKET ID <-> USER ID MAPPING
    this.playerIdRepository.delete(clientSocket.id);
    // BUILD DISCONNECTED EVENT
    const disconnectedEvent: MinPokerDisconnectedEvent = new MinPokerDisconnectedEvent();
    disconnectedEvent.playerId = playerId;
    disconnectedEvent.matchId = matchId;
    // Keep the reservation; a disconnect only changes the connection state.
    let updatedEvent: MinPokerUpdatedEvent | null = null;
    if (matchId) {
      const match: MinPokerGame | null = this.matchRepository.findOne(matchId);
      if (match) {
        updatedEvent = this.toUpdatedEvent(match);
      }
    }
    // RETURN RESULT
    return { disconnectedEvent, updatedEvent };
  }

  public async handleJoinCommand(clientSocket: Socket, command: MinPokerJoinCommand): Promise<MinPokerUpdatedEvent> {
    // GET PLAYER ID (validate before any room operations)
    const playerId: string = this.resolvePlayerId(clientSocket, command.playerId);
    const playerName: string = MinFactoryNameValidator.normalize(command.playerName);
    // GET MATCH
    const match: MinPokerGame = await this.findOrCreateMatch(command.matchId, command.correlationId);
    if (match.status !== MinPokerGameStatus.Waiting) {
      throw new ForbiddenException('Joining a started tournament is not available in v0.2.0');
    }
    // UPDATE MATCH
    match.addObserver(playerId, playerName);
    // SAVE MATCH
    const updatedMatch: MinPokerGame = this.matchRepository.save(match);
    // MOVE THE SOCKET ONLY AFTER THE PARTICIPANT HAS BEEN ACCEPTED
    this.roomSystem.removePlayerFromAllRooms(clientSocket);
    this.roomSystem.addPlayerToRoom(clientSocket, command.matchId);
    // RETURN EVENT
    return this.toUpdatedEvent(updatedMatch);
  }

  public handleLeaveCommand(clientSocket: Socket, command: MinPokerLeaveCommand): MinPokerUpdatedEvent | null {
    // GET PLAYER ID
    const playerId: string = this.resolvePlayerId(clientSocket, command.playerId);
    // GET MATCH
    const match: MinPokerGame | null = this.matchRepository.findOne(command.matchId);
    // BUILD EVENT
    let updatedEvent: MinPokerUpdatedEvent | null = null;
    // REMOVE PLAYER
    if (match) {
      match.removePlayer(playerId);
      if (match.hasParticipants()) {
        // IF ANY PLAYERS LEFT: UPDATE MATCH
        const updatedMatch: MinPokerGame = this.matchRepository.save(match);
        updatedEvent = this.toUpdatedEvent(updatedMatch);
      } else {
        // ELSE: DELETE MATCH
        this.matchRepository.delete(match.id);
        this.deckRepository.delete(match.id);
      }
    }
    // REMOVE SOCKET FROM ROOM
    this.roomSystem.removePlayerFromRoom(clientSocket, command.matchId);
    // RETURN EVENT
    return updatedEvent;
  }

  public async handleSeatCommand(clientSocket: Socket, command: MinPokerSeatCommand): Promise<MinPokerSeatResult> {
    const playerId: string = this.resolvePlayerId(clientSocket, command.playerId);
    // GET MATCH
    const match: MinPokerGame = await this.findOrCreateMatch(command.matchId, command.correlationId);
    if (match.status !== MinPokerGameStatus.Waiting) {
      throw new ForbiddenException('Tournament seating is not available after the start');
    }
    const observer: MinPokerPlayer | undefined = match.observers.get(playerId);
    if (!observer) {
      throw new ForbiddenException('Join the lobby before choosing a seat');
    }
    // UPDATE MATCH
    match.seatPlayer(observer, command.seat);
    // SAVE MATCH
    const updatedMatch: MinPokerGame = this.matchRepository.save(match);
    // RETURN EVENT
    return {
      updatedEvent: this.toUpdatedEvent(updatedMatch),
    };
  }

  public handlePauseCommand(_clientSocket: Socket, _command: MinPokerPauseCommand): Promise<never> {
    return Promise.reject(new ForbiddenException('Tournament controls are not available in v0.2.0'));
  }

  public handleResumeCommand(_clientSocket: Socket, _command: MinPokerResumeCommand): Promise<never> {
    return Promise.reject(new ForbiddenException('Tournament controls are not available in v0.2.0'));
  }

  public handleStartCommand(): Promise<never> {
    return Promise.reject(new ForbiddenException('Tournament start is not available in v0.2.0'));
  }

  private async findOrCreateMatch(matchId: string, correlationId: string): Promise<MinPokerGame> {
    const cachedMatch: MinPokerGame | null = this.matchRepository.findOne(matchId);
    if (cachedMatch) {
      return cachedMatch;
    } else {
      const entity: MinPokerGameEntity = await this.gameRepository.findOne(matchId, correlationId);
      const match: MinPokerGame = MinPokerEntityMapper.toDomain(entity);
      if (match.players.length !== match.tableSize) {
        match.players = Array.from({ length: match.tableSize }, () => null);
      }
      return this.matchRepository.save(match);
    }
  }

  private resolvePlayerId(clientSocket: Socket, playerId: string): string {
    const socketPlayerId: string | null =
      this.playerIdRepository.findOne(clientSocket.id) ?? clientSocket.data?.playerId ?? null;
    if (!socketPlayerId) {
      throw new ForbiddenException('Socket is not bound to a player');
    }

    if (playerId && playerId !== socketPlayerId) {
      throw new ForbiddenException('Player id mismatch');
    }

    return socketPlayerId;
  }

  private toUpdatedEvent(match: MinPokerGame): MinPokerUpdatedEvent {
    const connectedPlayerIds: Set<string> = new Set<string>();
    for (const player of match.players) {
      if (player && this.playerIdRepository.hasActiveConnection(player.id)) {
        connectedPlayerIds.add(player.id);
      }
    }
    for (const player of match.observers.values()) {
      if (this.playerIdRepository.hasActiveConnection(player.id)) {
        connectedPlayerIds.add(player.id);
      }
    }
    return MinPokerDomainMapper.toUpdatedEvent(match, connectedPlayerIds);
  }
}
