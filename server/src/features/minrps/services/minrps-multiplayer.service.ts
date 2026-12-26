import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { GameRuleException } from '../../../shared/exceptions/game-rule.exception.js';
import { MinRpsDomainMapper } from '../mapper/minrps-domain.mapper.js';
import { MinRpsGame } from '../models/domains/minrps-game.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload.js';
import { MinRpsMatchSyncPayload } from '../models/payloads/minrps-match-sync.payload.js';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload.js';
import type { MinRpsSocket } from '../models/minrps-socket-data.js';
import { MinRpsGameRepository } from '../repositories/minrps-game.repository.js';
import { MinRpsMatchRepository } from '../repositories/minrps-match.repository.js';
import { MinRpsGameOperationLock } from '../systems/minrps-game-operation-lock.js';
import { MinRpsErrorCode } from '../errors/error-codes/minrps-error-codes.js';

@Injectable()
export class MinRpsMultiplayerService {
  constructor(
    private readonly gameRepository: MinRpsGameRepository,
    private readonly matchRepository: MinRpsMatchRepository,
    private readonly gameOperationLock: MinRpsGameOperationLock,
  ) {}

  public handleConnection(client: MinRpsSocket): void {
    client.data.playerId = crypto.randomUUID();
  }

  public async handleDisconnect(client: MinRpsSocket): Promise<MinRpsMatchUpdatedPayload | null> {
    client.data.disconnecting = true;
    const playerId: string | undefined = client.data.playerId;
    const matchId: string | undefined = client.data.matchId ?? client.data.joiningMatchId;
    if (!matchId || !playerId) {
      return null;
    }

    return await this.gameOperationLock.runExclusive(matchId, () => {
      const match: MinRpsGame | null = this.matchRepository.findOne(matchId);
      if (!match) {
        return null;
      }

      match.removePlayer(playerId);
      if (match.isEmpty()) {
        this.matchRepository.delete(matchId);
      } else {
        this.matchRepository.save(match);
      }
      return MinRpsDomainMapper.toMatchUpdatedPayload(match);
    });
  }

  public async joinMatch(client: MinRpsSocket, command: MinRpsMatchJoinPayload): Promise<MinRpsMatchUpdatedPayload> {
    const gameId: string = command.matchId.toLowerCase();
    const playerId: string | undefined = client.data.playerId;
    if (!playerId || client.data.disconnecting) {
      throw new ForbiddenException('Socket is not available for joining a minRPS game');
    }
    if (client.data.joiningMatchId) {
      throw new ConflictException('A minRPS join is already in progress for this socket');
    }
    if (client.data.matchId && client.data.matchId !== gameId) {
      throw new ConflictException('A new socket connection is required to join another minRPS game');
    }

    if (client.data.matchId === gameId) {
      return await this.gameOperationLock.runExclusive(gameId, async () => {
        const game = await this.gameRepository.findOne(gameId, command.correlationId);
        if (!game) {
          throw new NotFoundException('MINRPS.GAME.NOT_FOUND');
        }
        const match: MinRpsGame | null = this.matchRepository.findOne(gameId);
        if (!match) {
          throw new NotFoundException('MINRPS.MATCH.NOT_FOUND');
        }
        return this.toParticipantPayload(match, playerId);
      });
    }

    client.data.joiningMatchId = gameId;
    try {
      return await this.gameOperationLock.runExclusive(gameId, async () => {
        const game = await this.gameRepository.findOne(gameId, command.correlationId);
        if (!game) {
          throw new NotFoundException('MINRPS.GAME.NOT_FOUND');
        }
        if (client.data.disconnecting) {
          throw new ConflictException('Socket disconnected while joining the minRPS game');
        }

        const previousMatch: MinRpsGame | null = this.matchRepository.findOne(gameId);
        const match: MinRpsGame = previousMatch ?? new MinRpsGame();
        match.id = gameId;
        let joinedRoom: boolean = false;
        let addedObserver: boolean = false;

        try {
          await client.join(gameId);
          joinedRoom = true;
          if (client.data.disconnecting) {
            throw new ConflictException('Socket disconnected while joining the minRPS game');
          }

          match.addObserver(playerId);
          addedObserver = true;
          client.data.matchId = gameId;
          this.matchRepository.save(match);
          return this.toParticipantPayload(match, playerId);
        } catch (error: unknown) {
          if (client.data.matchId === gameId) {
            delete client.data.matchId;
          }
          if (addedObserver) {
            match.removeObserver(playerId);
            if (match.isEmpty()) {
              this.matchRepository.delete(gameId);
            }
          }
          if (joinedRoom) {
            await client.leave(gameId);
          }
          throw error;
        }
      });
    } finally {
      if (client.data.joiningMatchId === gameId) {
        delete client.data.joiningMatchId;
      }
    }
  }

  public async playMatch(client: MinRpsSocket, command: MinRpsMatchPlayPayload): Promise<MinRpsMatchUpdatedPayload> {
    const gameId: string = command.matchId.toLowerCase();
    return await this.gameOperationLock.runExclusive(gameId, () => {
      const playerId: string = this.getJoinedPlayerId(client, gameId);
      const match: MinRpsGame | null = this.matchRepository.findOne(gameId);
      if (!match) {
        throw new NotFoundException(`Match with ID ${gameId} not found`);
      }
      if (playerId !== match.player1.id && playerId !== match.player2.id) {
        throw new GameRuleException(`Player with ID ${playerId} is not part of the match`);
      }
      const wasReady: boolean = match.isGameReady();
      if (match.player1.id === playerId) {
        match.setPlayer1Move(command.playerMove);
      } else if (match.player2.id === playerId) {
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

  public async seatPlayer(client: MinRpsSocket, command: MinRpsMatchSeatPayload): Promise<MinRpsMatchUpdatedPayload> {
    const gameId: string = this.getJoinedGameId(client);
    return await this.gameOperationLock.runExclusive(gameId, async () => {
      const playerId: string = this.getJoinedPlayerId(client, gameId);
      const game = await this.gameRepository.findOne(gameId, command.correlationId);
      if (!game) {
        throw new NotFoundException(MinRpsErrorCode.Match.MatchNotFound);
      }

      const match: MinRpsGame | null = this.matchRepository.findOne(gameId);
      if (!match) {
        throw new NotFoundException(MinRpsErrorCode.Match.MatchNotFound);
      }

      try {
        match.seatPlayer(playerId, command.seat);
      } catch (error: unknown) {
        if (error instanceof GameRuleException) {
          throw new ConflictException(error.message);
        }
        throw error;
      }
      const updatedMatch: MinRpsGame = this.matchRepository.save(match);
      return MinRpsDomainMapper.toMatchUpdatedPayload(updatedMatch);
    });
  }

  public async syncMatch(client: MinRpsSocket, command: MinRpsMatchSyncPayload): Promise<MinRpsMatchUpdatedPayload> {
    const gameId: string = this.getJoinedGameId(client);
    return await this.gameOperationLock.runExclusive(gameId, async () => {
      const playerId: string = this.getJoinedPlayerId(client, gameId);

      const game = await this.gameRepository.findOne(gameId, command.correlationId);
      if (!game) {
        throw new NotFoundException('MINRPS.GAME.NOT_FOUND');
      }

      const match: MinRpsGame | null = this.matchRepository.findOne(gameId);
      if (!match) {
        throw new NotFoundException('MINRPS.MATCH.NOT_FOUND');
      }

      return this.toParticipantPayload(match, playerId);
    });
  }

  public projectMatchUpdatedPayload(
    payload: MinRpsMatchUpdatedPayload,
    participantId: string | undefined,
  ): MinRpsMatchUpdatedPayload {
    const projected: MinRpsMatchUpdatedPayload = {
      ...payload,
      observers: payload.observers.filter((observerId: string) => observerId === participantId),
      resultHistory: [...payload.resultHistory],
    };
    const player1Id: string = payload.player1Id;
    const player2Id: string = payload.player2Id;

    if (player1Id !== participantId) {
      projected.player1Id = '';
    }
    if (player2Id !== participantId) {
      projected.player2Id = '';
    }
    if (!payload.player1HasSelectedMove || !payload.player2HasSelectedMove) {
      if (player1Id !== participantId) {
        projected.player1Move = MinRpsMove.None;
      }
      if (player2Id !== participantId) {
        projected.player2Move = MinRpsMove.None;
      }
    }
    return projected;
  }

  private getJoinedGameId(client: MinRpsSocket): string {
    if (!client.data.matchId || client.data.disconnecting) {
      throw new ForbiddenException(MinRpsErrorCode.Match.NotJoined);
    }
    return client.data.matchId;
  }

  private getJoinedPlayerId(client: MinRpsSocket, gameId: string): string {
    const matchId: string = this.getJoinedGameId(client);
    if (matchId !== gameId || !client.data.playerId) {
      throw new ForbiddenException(MinRpsErrorCode.Match.NotJoined);
    }
    return client.data.playerId;
  }

  private toParticipantPayload(match: MinRpsGame, playerId: string): MinRpsMatchUpdatedPayload {
    return this.projectMatchUpdatedPayload(MinRpsDomainMapper.toMatchUpdatedPayload(match), playerId);
  }
}
