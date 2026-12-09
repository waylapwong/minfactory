import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Socket } from 'socket.io';
import { GameRuleException } from '../../../shared/exceptions/game-rule.exception.js';
import { MinRpsDomainMapper } from '../mapper/minrps-domain.mapper.js';
import { MinRpsGame } from '../models/domains/minrps-game.js';
import { MinRpsPlayer } from '../models/domains/minrps-player.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchConnectedPayload } from '../models/payloads/minrps-match-connected.payload.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchLeavePayload } from '../models/payloads/minrps-match-leave.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload.js';
import { MinRpsMatchSyncPayload } from '../models/payloads/minrps-match-sync.payload.js';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload.js';
import { MinRpsGameRepository } from '../repositories/minrps-game.repository.js';
import { MinRpsMatchRepository } from '../repositories/minrps-match.repository.js';
import { MinRpsPlayerIdRepository } from '../repositories/minrps-player-id.repository.js';
import { MinRpsGameOperationLock } from '../systems/minrps-game-operation-lock.js';
import { MinRpsRoomSystem } from '../systems/minrps-room.system.js';

@Injectable()
export class MinRpsMultiplayerService {
  private readonly pendingJoins: Map<string, string> = new Map<string, string>();

  constructor(
    private readonly gameRepository: MinRpsGameRepository,
    private readonly matchRepository: MinRpsMatchRepository,
    private readonly playerIdRepository: MinRpsPlayerIdRepository,
    private readonly roomSystem: MinRpsRoomSystem,
    private readonly gameOperationLock: MinRpsGameOperationLock,
  ) {}

  public handleConnection(client: Socket): MinRpsMatchConnectedPayload {
    // Build event payload
    const event: MinRpsMatchConnectedPayload = new MinRpsMatchConnectedPayload();
    event.playerId = crypto.randomUUID();
    // Register player in registry
    this.playerIdRepository.save(client.id, event.playerId);
    // Return event payload
    return event;
  }

  public async handleDisconnect(client: Socket): Promise<MinRpsMatchUpdatedPayload | null> {
    const playerId: string | null = this.playerIdRepository.findOne(client.id);
    const roomName: string | null =
      this.roomSystem.getPlayerRoomName(client) ?? this.pendingJoins.get(client.id) ?? null;
    if (!roomName) {
      this.playerIdRepository.delete(client.id);
      return null;
    }

    return await this.gameOperationLock.runExclusive(roomName, () => {
      const match: MinRpsGame | null = this.matchRepository.findOne(roomName);
      this.roomSystem.removePlayerFromRoom(client, roomName);
      this.playerIdRepository.delete(client.id);
      if (!match || !playerId) {
        return null;
      }

      match.removePlayer(playerId);
      if (match.isEmpty()) {
        this.matchRepository.delete(roomName);
      } else {
        this.matchRepository.save(match);
      }
      return MinRpsDomainMapper.toMatchUpdatedPayload(match);
    });
  }

  public async joinMatch(client: Socket, command: MinRpsMatchJoinPayload): Promise<MinRpsMatchUpdatedPayload> {
    const gameId: string = command.matchId.toLowerCase();
    this.pendingJoins.set(client.id, gameId);
    try {
      return await this.gameOperationLock.runExclusive(gameId, async () => {
        const game = await this.gameRepository.findOne(gameId, command.correlationId);
        if (!game) {
          throw new NotFoundException('MINRPS.GAME.NOT_FOUND');
        }

        this.roomSystem.addPlayerToRoom(client, gameId);
        const match: MinRpsGame = this.matchRepository.findOrCreate(gameId);
        match.addObserver(command.playerId);
        const updatedMatch: MinRpsGame = this.matchRepository.save(match);
        return MinRpsDomainMapper.toMatchUpdatedPayload(updatedMatch);
      });
    } finally {
      if (this.pendingJoins.get(client.id) === gameId) {
        this.pendingJoins.delete(client.id);
      }
    }
  }

  public async leaveMatch(client: Socket, command: MinRpsMatchLeavePayload): Promise<MinRpsMatchUpdatedPayload> {
    const gameId: string = command.matchId.toLowerCase();
    return await this.gameOperationLock.runExclusive(gameId, () => {
      const match: MinRpsGame | null = this.matchRepository.findOne(gameId);
      if (!match) {
        throw new NotFoundException(`Match with ID ${gameId} not found`);
      }

      this.roomSystem.removePlayerFromRoom(client, gameId);
      match.removePlayer(command.playerId);
      if (match.isEmpty()) {
        this.matchRepository.delete(gameId);
      } else {
        this.matchRepository.save(match);
      }
      return MinRpsDomainMapper.toMatchUpdatedPayload(match);
    });
  }

  public async playMatch(command: MinRpsMatchPlayPayload): Promise<MinRpsMatchUpdatedPayload> {
    const gameId: string = command.matchId.toLowerCase();
    return await this.gameOperationLock.runExclusive(gameId, () => {
      const match: MinRpsGame | null = this.matchRepository.findOne(gameId);
      if (!match) {
        throw new NotFoundException(`Match with ID ${gameId} not found`);
      }
      if (command.playerId !== match.player1.id && command.playerId !== match.player2.id) {
        throw new GameRuleException(`Player with ID ${command.playerId} is not part of the match`);
      }
      const wasReady: boolean = match.isGameReady();
      if (match.player1.id === command.playerId) {
        match.setPlayer1Move(command.playerMove);
      } else if (match.player2.id === command.playerId) {
        match.setPlayer2Move(command.playerMove);
      }

      if (!wasReady && match.isGameReady()) {
        match.appendResultToHistory(match.getResult());
      }

      const updatedMatch: MinRpsGame = this.matchRepository.save(match);
      const payload: MinRpsMatchUpdatedPayload = MinRpsDomainMapper.toMatchUpdatedPayload(updatedMatch);
      if (!updatedMatch.isGameReady()) {
        payload.player1Move = MinRpsMove.None;
        payload.player2Move = MinRpsMove.None;
      }
      return payload;
    });
  }

  public async resetMatch(matchId: string): Promise<MinRpsMatchUpdatedPayload> {
    const gameId: string = matchId.toLowerCase();
    return await this.gameOperationLock.runExclusive(gameId, () => {
      const match: MinRpsGame | null = this.matchRepository.findOne(gameId);
      if (!match) {
        throw new NotFoundException(`Match with ID ${gameId} not found`);
      }
      match.resetPlayerMoves();
      const updatedMatch: MinRpsGame = this.matchRepository.save(match);
      return MinRpsDomainMapper.toMatchUpdatedPayload(updatedMatch);
    });
  }

  public async seatPlayer(command: MinRpsMatchSeatPayload): Promise<MinRpsMatchUpdatedPayload> {
    const gameId: string = command.matchId.toLowerCase();
    return await this.gameOperationLock.runExclusive(gameId, async () => {
      const game = await this.gameRepository.findOne(gameId, command.correlationId);
      if (!game) {
        throw new NotFoundException('MINRPS.GAME.NOT_FOUND');
      }

      const match: MinRpsGame = this.matchRepository.findOrCreate(gameId);
      const player: MinRpsPlayer = new MinRpsPlayer();
      player.id = command.playerId;
      player.name = command.playerName;
      match.seatPlayer(player, command.seat);
      const updatedMatch: MinRpsGame = this.matchRepository.save(match);
      return MinRpsDomainMapper.toMatchUpdatedPayload(updatedMatch);
    });
  }

  public async syncMatch(client: Socket, command: MinRpsMatchSyncPayload): Promise<MinRpsMatchUpdatedPayload> {
    const gameId: string = command.matchId.toLowerCase();
    return await this.gameOperationLock.runExclusive(gameId, async () => {
      if (this.roomSystem.getPlayerRoomName(client) !== gameId) {
        throw new ForbiddenException('Socket is not a participant in this minRPS game');
      }

      const game = await this.gameRepository.findOne(gameId, command.correlationId);
      if (!game) {
        throw new NotFoundException('MINRPS.GAME.NOT_FOUND');
      }

      const match: MinRpsGame | null = this.matchRepository.findOne(gameId);
      if (!match) {
        throw new NotFoundException('MINRPS.MATCH.NOT_FOUND');
      }

      const snapshot: MinRpsMatchUpdatedPayload = MinRpsDomainMapper.toMatchUpdatedPayload(match);
      if (!match.isGameReady()) {
        const playerId: string | null = this.playerIdRepository.findOne(client.id);
        if (playerId !== match.player1.id) {
          snapshot.player1Move = MinRpsMove.None;
        }
        if (playerId !== match.player2.id) {
          snapshot.player2Move = MinRpsMove.None;
        }
      }

      return snapshot;
    });
  }
}
