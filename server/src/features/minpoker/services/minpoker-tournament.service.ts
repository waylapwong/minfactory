import { ConflictException, ForbiddenException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { Socket } from 'socket.io';
import { MinFactoryAccountDeletionService } from '../../minfactory/services/minfactory-account-deletion.service.js';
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
import { MinPokerParticipantAction } from '../models/enums/minpoker-participant-action.enum.js';
import { MinPokerManageParticipantCommand } from '../models/commands/minpoker-manage-participant.command.js';
import { MinPokerSyncCommand } from '../models/commands/minpoker-sync.command.js';
import { MinPokerConnectedEvent } from '../models/events/minpoker-connected.event.js';
import { MinPokerDisconnectedEvent } from '../models/events/minpoker-disconnected.event.js';
import { MinPokerUpdatedEvent } from '../models/events/minpoker-updated.event.js';
import { MinPokerDeckRepository } from '../repositories/minpoker-deck.repository.js';
import { MinPokerGameRepository } from '../repositories/minpoker-game.repository.js';
import { MinPokerMatchRepository } from '../repositories/minpoker-match.repository.js';
import { MinPokerParticipationRepository } from '../repositories/minpoker-participation.repository.js';
import { MinPokerSocket } from '../models/minpoker-socket-data.js';
import { MinPokerBanEntity } from '../models/entities/minpoker-ban.entity.js';
import { MinPokerParticipationEntity } from '../models/entities/minpoker-participation.entity.js';
import { MinPokerGamePolicy } from '../policies/minpoker-game.policy.js';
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
    private readonly participationRepository: MinPokerParticipationRepository,
    private readonly gamePolicy: MinPokerGamePolicy,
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

      const participant: MinPokerPlayer | null = match.findParticipantByPrincipalKey(`account:${userId}`);
      if (!participant) {
        continue;
      }

      if (match.status === MinPokerGameStatus.Waiting) {
        match.removePlayer(participant.id);
        if (!match.hasParticipants()) {
          continue;
        }
      } else {
        match.anonymizeParticipant(participant.id);
      }

      this.matchRepository.save(match);
    }

    await this.participationRepository.deleteByPrincipalKey(`account:${userId}`);
    this.roomSystem.disconnectPlayerById(`account:${userId}`);
  }

  public handleConnectionCommand(clientSocket: MinPokerSocket): MinPokerConnectedEvent {
    const principalKey: string = this.resolvePrincipalKey(clientSocket);
    this.roomSystem.disconnectPlayerById(principalKey, clientSocket.id);
    const event: MinPokerConnectedEvent = new MinPokerConnectedEvent();
    return event;
  }

  public handleDisconnectCommand(clientSocket: MinPokerSocket): MinPokerDisconnectResult | null {
    const principalKey: string | null = clientSocket.data.principalKey ?? null;
    const matchId: string | null = this.roomSystem.getPlayerRoomName(clientSocket);
    this.roomSystem.removePlayerFromAllRooms(clientSocket);
    if (!principalKey) {
      return null;
    }
    const disconnectedEvent: MinPokerDisconnectedEvent = new MinPokerDisconnectedEvent();
    disconnectedEvent.playerId = clientSocket.data.participantId ?? '';
    disconnectedEvent.matchId = matchId;
    let updatedEvent: MinPokerUpdatedEvent | null = null;
    if (matchId) {
      const match: MinPokerGame | null = this.matchRepository.findOne(matchId);
      if (match) {
        updatedEvent = this.toUpdatedEvent(match);
      }
    }
    return { disconnectedEvent, updatedEvent };
  }

  public async handleJoinCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerJoinCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const principalKey: string = this.resolvePrincipalKey(clientSocket);
    const playerName: string = MinFactoryNameValidator.normalize(command.playerName);
    if (
      clientSocket.data.accountId &&
      clientSocket.data.guestPrincipalKey &&
      (await this.participationRepository.findByPrincipalKey(clientSocket.data.guestPrincipalKey))
    ) {
      throw new ConflictException('Leave your guest participation before joining with an account');
    }

    const match: MinPokerGame = await this.findOrCreateMatch(command.matchId, command.correlationId);
    if (match.status !== MinPokerGameStatus.Waiting) {
      throw new ForbiddenException('Joining a started tournament is not available in v0.2.0');
    }
    const participation: MinPokerParticipationEntity = await this.participationRepository.add(
      command.matchId,
      principalKey,
      playerName,
      playerName.toLowerCase(),
    );
    match.addObserver(participation.participantId, participation.name, principalKey);
    clientSocket.data.participantId = participation.participantId;
    const updatedMatch: MinPokerGame = this.matchRepository.save(match);
    this.roomSystem.removePlayerFromAllRooms(clientSocket);
    this.roomSystem.addPlayerToRoom(clientSocket, command.matchId);
    return this.toUpdatedEvent(updatedMatch);
  }

  public async handleLeaveCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerLeaveCommand,
  ): Promise<MinPokerUpdatedEvent | null> {
    const match: MinPokerGame | null = this.matchRepository.findOne(command.matchId);
    const principalKey: string = this.resolvePrincipalKey(clientSocket);
    const participation: MinPokerParticipationEntity | null =
      await this.participationRepository.findByPrincipalKey(principalKey);
    if (!match || !participation || participation.gameId !== command.matchId) {
      return match ? this.toUpdatedEvent(match) : null;
    }

    await this.participationRepository.delete(command.matchId, participation.participantId);
    match.removePlayer(participation.participantId);
    clientSocket.data.participantId = undefined;
    this.matchRepository.save(match);
    if (clientSocket.data.accountId !== match.creatorId) {
      this.roomSystem.removePlayerFromRoom(clientSocket, command.matchId);
    }
    return this.toUpdatedEvent(match);
  }

  public async handleManageParticipantCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerManageParticipantCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const gameEntity: MinPokerGameEntity = await this.gameRepository.findOne(command.matchId, command.correlationId);
    if (!this.gamePolicy.manage(clientSocket.data.accountId, gameEntity.creator.id)) {
      throw new ForbiddenException('Only the game creator can manage participants');
    }

    const match: MinPokerGame = await this.findOrCreateMatch(command.matchId, command.correlationId);
    const target: MinPokerPlayer | null =
      match.players
        .concat([...match.observers.values()])
        .find((player: MinPokerPlayer | null) => player?.id === command.participantId) ?? null;
    if (
      target &&
      target.principalKey === clientSocket.data.principalKey &&
      command.action !== MinPokerParticipantAction.Unban
    ) {
      throw new ConflictException('The creator must use the leave action for their own participation');
    }

    if (command.action === MinPokerParticipantAction.Unban) {
      await this.participationRepository.unban(command.matchId, command.participantId);
    } else if (command.action === MinPokerParticipantAction.Ban) {
      const ban: MinPokerBanEntity = await this.participationRepository.ban(command.matchId, command.participantId);
      match.removePlayer(ban.participantId);
      this.roomSystem.disconnectPlayerById(ban.principalKey);
    } else {
      const participation: MinPokerParticipationEntity | null = await this.participationRepository.delete(
        command.matchId,
        command.participantId,
      );
      if (!participation) {
        throw new NotFoundException('Participant not found');
      }
      match.removePlayer(participation.participantId);
      this.roomSystem.disconnectPlayerById(participation.principalKey);
    }

    this.matchRepository.save(match);
    return this.toUpdatedEvent(match);
  }

  public async handleSyncCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerSyncCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const gameEntity: MinPokerGameEntity = await this.gameRepository.findOne(command.matchId, command.correlationId);
    if (!this.gamePolicy.manage(clientSocket.data.accountId, gameEntity.creator.id)) {
      throw new ForbiddenException('Only the game creator can manage this lobby');
    }

    const match: MinPokerGame = await this.findOrCreateMatch(command.matchId, command.correlationId);
    this.roomSystem.removePlayerFromAllRooms(clientSocket);
    this.roomSystem.addPlayerToRoom(clientSocket, command.matchId);
    clientSocket.data.participantId = match.findParticipantByPrincipalKey(this.resolvePrincipalKey(clientSocket))?.id;
    return this.toUpdatedEvent(match);
  }

  public async toUpdatedEventForSocket(matchId: string, clientSocket: MinPokerSocket): Promise<MinPokerUpdatedEvent> {
    const match: MinPokerGame = await this.findOrCreateMatch(matchId, '');
    const event: MinPokerUpdatedEvent = this.toUpdatedEvent(match);
    event.isOwner = this.gamePolicy.manage(clientSocket.data.accountId, match.creatorId);
    event.ownParticipantId = match.findParticipantByPrincipalKey(this.resolvePrincipalKey(clientSocket))?.id ?? null;
    if (event.isOwner) {
      const bans: MinPokerBanEntity[] = await this.participationRepository.findAllBansByGameId(matchId);
      event.bannedParticipants = bans.map((ban: MinPokerBanEntity) => ({
        id: ban.participantId,
        name: ban.name,
      }));
    }
    return event;
  }

  public async handleSeatCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerSeatCommand,
  ): Promise<MinPokerSeatResult> {
    const principalKey: string = this.resolvePrincipalKey(clientSocket);
    const match: MinPokerGame = await this.findOrCreateMatch(command.matchId, command.correlationId);
    if (match.status !== MinPokerGameStatus.Waiting) {
      throw new ForbiddenException('Tournament seating is not available after the start');
    }
    const participation: MinPokerParticipationEntity | null =
      await this.participationRepository.findByPrincipalKey(principalKey);
    if (!participation || participation.gameId !== command.matchId) {
      throw new ForbiddenException('Join the lobby before choosing a seat');
    }
    const seated: MinPokerParticipationEntity = await this.participationRepository.seat(
      command.matchId,
      participation.participantId,
      command.seat,
    );
    const observer: MinPokerPlayer | undefined = match.observers.get(seated.participantId);
    if (!observer) {
      throw new NotFoundException('Participant is not present in the lobby state');
    }
    match.seatPlayer(observer, command.seat);
    const updatedMatch: MinPokerGame = this.matchRepository.save(match);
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
    }

    const entity: MinPokerGameEntity = await this.gameRepository.findOne(matchId, correlationId);
    const match: MinPokerGame = MinPokerEntityMapper.toDomain(entity);
    if (match.players.length !== match.tableSize) {
      match.players = Array.from({ length: match.tableSize }, () => null);
    }
    const participations: MinPokerParticipationEntity[] = await this.participationRepository.findAllByGameId(matchId);
    for (const participation of participations) {
      match.addObserver(participation.participantId, participation.name, participation.principalKey);
      if (participation.seat !== null) {
        const observer: MinPokerPlayer | undefined = match.observers.get(participation.participantId);
        if (observer) {
          match.seatPlayer(observer, participation.seat);
        }
      }
    }
    return this.matchRepository.save(match);
  }

  private resolvePrincipalKey(clientSocket: MinPokerSocket): string {
    const principalKey: string | undefined = clientSocket.data.principalKey;
    if (!principalKey) {
      throw new ForbiddenException('Socket is not bound to a valid participant');
    }
    return principalKey;
  }

  private toUpdatedEvent(match: MinPokerGame): MinPokerUpdatedEvent {
    const connectedPlayerIds: Set<string> = new Set<string>();
    for (const player of match.players) {
      if (player && this.roomSystem.hasActiveConnection(player.principalKey)) {
        connectedPlayerIds.add(player.principalKey);
      }
    }
    for (const player of match.observers.values()) {
      if (this.roomSystem.hasActiveConnection(player.principalKey)) {
        connectedPlayerIds.add(player.principalKey);
      }
    }
    return MinPokerDomainMapper.toUpdatedEvent(match, connectedPlayerIds);
  }
}
