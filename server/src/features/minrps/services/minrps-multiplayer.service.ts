import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';
import { GameRuleException } from '../../../shared/exceptions/game-rule.exception.js';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { MinRpsDomainMapper } from '../mapper/minrps-domain.mapper.js';
import { MinRpsMatch } from '../models/domains/minrps-match.js';
import { MinRpsResult } from '../models/enums/minrps-game-result.enum.js';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchJoinPayload } from '../models/payloads/minrps-match-join.payload.js';
import { MinRpsMatchPlayPayload } from '../models/payloads/minrps-match-play.payload.js';
import { MinRpsMatchReleasePayload } from '../models/payloads/minrps-match-release.payload.js';
import { MinRpsMatchSeatPayload } from '../models/payloads/minrps-match-seat.payload.js';
import { MinRpsMatchSyncPayload } from '../models/payloads/minrps-match-sync.payload.js';
import { MinRpsMatchState } from '../models/payloads/minrps-match-state.js';
import { MinRpsMatchUpdate } from '../models/payloads/minrps-match-update.js';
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
  private readonly matchUpdatesSubject: Subject<MinRpsMatchUpdate> = new Subject<MinRpsMatchUpdate>();
  private readonly resultTimers: Map<string, ReturnType<typeof setTimeout>> = new Map<
    string,
    ReturnType<typeof setTimeout>
  >();
  public readonly matchUpdates$: Observable<MinRpsMatchUpdate> = this.matchUpdatesSubject.asObservable();

  constructor(
    private readonly gameRepository: MinRpsGameRepository,
    private readonly matchRepository: MinRpsMatchRepository,
    private readonly gameOperationLock: MinRpsGameOperationLock,
  ) {}

  public handleConnection(client: MinRpsSocket): void {
    client.data.playerId = crypto.randomUUID();
  }

  public async handleDisconnect(client: MinRpsSocket): Promise<MinRpsMatchState | null> {
    client.data.disconnecting = true;
    const playerId: string | undefined = client.data.playerId;
    const matchId: string | undefined = client.data.matchId ?? client.data.joiningMatchId;
    if (!matchId || !playerId) {
      return null;
    }

    return await this.gameOperationLock.runExclusive(matchId, () => {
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
      const snapshot: MinRpsMatchState = MinRpsDomainMapper.toMatchState(match);
      this.publishMatchUpdate(snapshot);
      return snapshot;
    });
  }

  public async joinMatch(client: MinRpsSocket, command: MinRpsMatchJoinPayload): Promise<MinRpsMatchState> {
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
        return MinRpsDomainMapper.toMatchState(match);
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
          const snapshot: MinRpsMatchState = MinRpsDomainMapper.toMatchState(match);
          this.publishMatchUpdate(snapshot, command.correlationId, playerId);
          return snapshot;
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

  public async playMatch(client: MinRpsSocket, command: MinRpsMatchPlayPayload): Promise<MinRpsMatchState> {
    const gameId: string = command.matchId.toLowerCase();
    return await this.gameOperationLock.runExclusive(gameId, () => {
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
      const snapshot: MinRpsMatchState = MinRpsDomainMapper.toMatchState(updatedMatch);
      this.publishMatchUpdate(snapshot, command.correlationId);
      return snapshot;
    });
  }

  public async releasePlayer(client: MinRpsSocket, command: MinRpsMatchReleasePayload): Promise<MinRpsMatchState> {
    const gameId: string = this.getJoinedGameId(client);
    return await this.gameOperationLock.runExclusive(gameId, () => {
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
      const snapshot: MinRpsMatchState = MinRpsDomainMapper.toMatchState(updatedMatch);
      this.publishMatchUpdate(snapshot, command.correlationId);
      return snapshot;
    });
  }

  public async seatPlayer(client: MinRpsSocket, command: MinRpsMatchSeatPayload): Promise<MinRpsMatchState> {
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
      const snapshot: MinRpsMatchState = MinRpsDomainMapper.toMatchState(updatedMatch);
      this.publishMatchUpdate(snapshot, command.correlationId);
      return snapshot;
    });
  }

  public async syncMatch(client: MinRpsSocket, command: MinRpsMatchSyncPayload): Promise<MinRpsMatchState> {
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

      return MinRpsDomainMapper.toMatchState(match);
    });
  }

  public projectMatchUpdatedPayload(
    state: MinRpsMatchState,
    participantId: string | undefined,
  ): MinRpsMatchUpdatedPayload {
    const ownSeat: 1 | 2 | null =
      state.seats[0].playerId === participantId ? 1 : state.seats[1].playerId === participantId ? 2 : null;
    const isResult: boolean = state.phase === MinRpsMatchPhase.Result;
    const projectedSeats: MinRpsMatchUpdatedPayload['seats'] = [
      this.projectSeat(state.seats[0], ownSeat === 1 || isResult),
      this.projectSeat(state.seats[1], ownSeat === 2 || isResult),
    ];

    return {
      matchId: state.matchId,
      ownSeat,
      seats: projectedSeats,
      spectatorCount: state.observers.length,
      phase: state.phase,
      encounterId: state.phase === MinRpsMatchPhase.Waiting ? null : state.encounterId,
      roundNumber: state.phase === MinRpsMatchPhase.Waiting ? null : state.roundNumber,
      result: isResult ? this.toSnapshotResult(state.result) : null,
      history: state.history.map((result: MinRpsResult) => this.toSnapshotResult(result)!),
    };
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

  private projectSeat(
    seat: MinRpsMatchState['seats'][number],
    revealMove: boolean,
  ): MinRpsMatchUpdatedPayload['seats'][number] {
    const projected: MinRpsMatchUpdatedPayload['seats'][number] = {
      occupied: seat.occupied,
      confirmed: seat.confirmed,
    };
    if (revealMove && seat.move !== MinRpsMove.None) {
      projected.move = seat.move;
    }
    return projected;
  }

  private toSnapshotResult(result: MinRpsResult): 1 | 2 | 'draw' | null {
    switch (result) {
      case MinRpsResult.Player1:
        return 1;
      case MinRpsResult.Player2:
        return 2;
      case MinRpsResult.Draw:
        return 'draw';
      case MinRpsResult.None:
        return null;
    }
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
      await this.gameOperationLock.runExclusive(matchId, () => {
        if (this.resultTimers.get(matchId) !== timer) {
          return;
        }
        const match: MinRpsMatch | null = this.matchRepository.findOne(matchId);
        if (!match || !match.advanceRound(encounterId, roundNumber)) {
          return;
        }
        this.matchRepository.save(match);
        const snapshot: MinRpsMatchState = MinRpsDomainMapper.toMatchState(match);
        this.publishMatchUpdate(snapshot);
      });
    } catch (error: unknown) {
      this.logger.error('Failed to advance minRPS match after result timer');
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

  private publishMatchUpdate(
    state: MinRpsMatchState,
    correlationId: string = '',
    excludedParticipantId?: string,
  ): void {
    this.matchUpdatesSubject.next(new MinRpsMatchUpdate(state, correlationId, excludedParticipantId));
  }
}
