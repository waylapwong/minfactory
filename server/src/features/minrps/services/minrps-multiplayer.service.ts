import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';
import { GameRuleException } from '../../../shared/exceptions/game-rule.exception.js';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { MinRpsDomainMapper } from '../mapper/minrps-domain.mapper.js';
import { MinRpsMatch } from '../models/domains/minrps-match.js';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchReleasePayload } from '../models/payloads/minrps-match-release.payload.js';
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
  private readonly RESULT_PHASE_MS = 3000;
  private readonly logger: LoggerService = new LoggerService(MinRpsMultiplayerService.name);
  private readonly matchUpdatesSubject: Subject<MinRpsMatchUpdatedPayload> = new Subject<MinRpsMatchUpdatedPayload>();
  private readonly resultTimers: Map<string, ReturnType<typeof setTimeout>> = new Map<
    string,
    ReturnType<typeof setTimeout>
  >();
  private matchUpdateHandler: ((payload: MinRpsMatchUpdatedPayload) => Promise<void>) | null = null;
  public readonly matchUpdates$: Observable<MinRpsMatchUpdatedPayload> = this.matchUpdatesSubject.asObservable();

  constructor(
    private readonly gameRepository: MinRpsGameRepository,
    private readonly matchRepository: MinRpsMatchRepository,
    private readonly gameOperationLock: MinRpsGameOperationLock,
  ) {}

  public setMatchUpdateHandler(handler: (payload: MinRpsMatchUpdatedPayload) => Promise<void>): void {
    this.matchUpdateHandler = handler;
  }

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

    return await this.gameOperationLock.runExclusive(matchId, async () => {
      const match: MinRpsMatch | null = this.matchRepository.findOne(matchId);
      if (!match) {
        return null;
      }

      match.removePlayer(playerId);
      if (match.isEmpty()) {
        this.matchRepository.delete(matchId);
        this.clearResultTimer(matchId);
      } else {
        this.matchRepository.save(match);
        if (match.phase === MinRpsMatchPhase.Waiting) {
          this.clearResultTimer(matchId);
        }
      }
      const snapshot: MinRpsMatchUpdatedPayload = MinRpsDomainMapper.toMatchUpdatedPayload(match);
      await this.publishMatchUpdate(snapshot);
      return snapshot;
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
        const match: MinRpsMatch | null = this.matchRepository.findOne(gameId);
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

        const previousMatch: MinRpsMatch | null = this.matchRepository.findOne(gameId);
        const match: MinRpsMatch = previousMatch ?? new MinRpsMatch();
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
    return await this.gameOperationLock.runExclusive(gameId, async () => {
      const playerId: string = this.getJoinedPlayerId(client, gameId);
      const match: MinRpsMatch | null = this.matchRepository.findOne(gameId);
      if (!match) {
        throw new NotFoundException(`Match with ID ${gameId} not found`);
      }
      match.play(playerId, command.playerMove, command.encounterId, command.roundNumber);
      const updatedMatch: MinRpsMatch = this.matchRepository.save(match);
      if (updatedMatch.phase === MinRpsMatchPhase.Result) {
        this.scheduleResultTimer(gameId, updatedMatch.encounterId, updatedMatch.roundNumber);
      }
      const snapshot: MinRpsMatchUpdatedPayload = MinRpsDomainMapper.toMatchUpdatedPayload(updatedMatch);
      await this.publishMatchUpdate(snapshot);
      return snapshot;
    });
  }

  public async releasePlayer(
    client: MinRpsSocket,
    command: MinRpsMatchReleasePayload,
  ): Promise<MinRpsMatchUpdatedPayload> {
    const gameId: string = this.getJoinedGameId(client);
    return await this.gameOperationLock.runExclusive(gameId, async () => {
      const playerId: string = this.getJoinedPlayerId(client, gameId);
      const match: MinRpsMatch | null = this.matchRepository.findOne(gameId);
      if (!match) {
        throw new NotFoundException(MinRpsErrorCode.Match.MatchNotFound);
      }
      try {
        match.releasePlayer(playerId);
      } catch (error: unknown) {
        if (error instanceof GameRuleException) {
          throw new ConflictException(error.message);
        }
        throw error;
      }
      this.clearResultTimer(gameId);
      const updatedMatch: MinRpsMatch = this.matchRepository.save(match);
      const snapshot: MinRpsMatchUpdatedPayload = MinRpsDomainMapper.toMatchUpdatedPayload(updatedMatch);
      await this.publishMatchUpdate(snapshot);
      return snapshot;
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

      const match: MinRpsMatch | null = this.matchRepository.findOne(gameId);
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
      const updatedMatch: MinRpsMatch = this.matchRepository.save(match);
      const snapshot: MinRpsMatchUpdatedPayload = MinRpsDomainMapper.toMatchUpdatedPayload(updatedMatch);
      await this.publishMatchUpdate(snapshot);
      return snapshot;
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

      const match: MinRpsMatch | null = this.matchRepository.findOne(gameId);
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

  private toParticipantPayload(match: MinRpsMatch, playerId: string): MinRpsMatchUpdatedPayload {
    return this.projectMatchUpdatedPayload(MinRpsDomainMapper.toMatchUpdatedPayload(match), playerId);
  }

  private scheduleResultTimer(matchId: string, encounterId: string, roundNumber: number): void {
    this.clearResultTimer(matchId);
    const timer: ReturnType<typeof setTimeout> = setTimeout(() => {
      void this.advanceRoundAfterResult(matchId, encounterId, roundNumber, timer);
    }, this.RESULT_PHASE_MS);
    this.resultTimers.set(matchId, timer);
  }

  private async advanceRoundAfterResult(
    matchId: string,
    encounterId: string,
    roundNumber: number,
    timer: ReturnType<typeof setTimeout>,
  ): Promise<void> {
    try {
      await this.gameOperationLock.runExclusive(matchId, async () => {
        if (this.resultTimers.get(matchId) !== timer) {
          return;
        }
        const match: MinRpsMatch | null = this.matchRepository.findOne(matchId);
        if (!match || !match.advanceRound(encounterId, roundNumber)) {
          return;
        }
        this.matchRepository.save(match);
        const snapshot: MinRpsMatchUpdatedPayload = MinRpsDomainMapper.toMatchUpdatedPayload(match);
        await this.publishMatchUpdate(snapshot);
      });
    } catch (error: unknown) {
      this.logger.error(
        `Failed to advance minRPS match ${matchId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      if (this.resultTimers.get(matchId) === timer) {
        this.resultTimers.delete(matchId);
      }
    }
  }

  private clearResultTimer(matchId: string): void {
    const timer: ReturnType<typeof setTimeout> | undefined = this.resultTimers.get(matchId);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.resultTimers.delete(matchId);
    }
  }

  private async publishMatchUpdate(payload: MinRpsMatchUpdatedPayload): Promise<void> {
    if (this.matchUpdateHandler) {
      await this.matchUpdateHandler(payload);
    } else {
      this.matchUpdatesSubject.next(payload);
    }
  }
}
