import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { randomInt } from 'node:crypto';
import { LoggerService } from '../../../core/logging/services/logger.service.js';
import { MinFactoryAccountDeletionService } from '../../minfactory/services/minfactory-account-deletion.service.js';
import { MinPokerDomainMapper } from '../mapper/minpoker-domain.mapper.js';
import { MinPokerEntityMapper } from '../mapper/minpoker-entity.mapper.js';
import { MinPokerJoinCommand } from '../models/commands/minpoker-join.command.js';
import { MinPokerBetActionCommand } from '../models/commands/minpoker-bet-action.command.js';
import { MinPokerLeaveCommand } from '../models/commands/minpoker-leave.command.js';
import { MinPokerPauseCommand } from '../models/commands/minpoker-pause.command.js';
import { MinPokerResumeCommand } from '../models/commands/minpoker-resume.command.js';
import { MinPokerSeatCommand } from '../models/commands/minpoker-seat.command.js';
import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerBetAction } from '../models/enums/minpoker-bet-action.enum.js';
import { MinPokerConfirmedState } from '../models/domains/minpoker-confirmed-state.js';
import { MinPokerDeck } from '../models/domains/minpoker-deck.js';
import { MinPokerPlayer } from '../models/domains/minpoker-player.js';
import { MinPokerStartCommand } from '../models/commands/minpoker-start.command.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinPokerGameStatus } from '../models/enums/minpoker-game-status.enum.js';
import { MinPokerParticipantAction } from '../models/enums/minpoker-participant-action.enum.js';
import { MinPokerBettingStreet } from '../models/enums/minpoker-betting-street.enum.js';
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
import { MinPokerGameOperationLock } from '../systems/minpoker-game-operation-lock.js';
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
export class MinPokerTournamentService implements OnModuleInit, OnModuleDestroy {
  private readonly logger: LoggerService = new LoggerService(MinPokerTournamentService.name);
  private readonly betActionReceipts: Map<
    string,
    { command: MinPokerBetActionCommand; event: MinPokerUpdatedEvent; principalKey: string }
  > = new Map();
  private readonly runoutTimers: Map<
    string,
    { timer: ReturnType<typeof setTimeout>; generation: number; handId: string; turnId: number }
  > = new Map();
  private runoutGeneration: number = 0;
  private runoutUpdateHandler: ((event: MinPokerUpdatedEvent) => Promise<void>) | null = null;

  constructor(
    private readonly accountDeletionService: MinFactoryAccountDeletionService,
    private readonly deckRepository: MinPokerDeckRepository,
    private readonly gameRepository: MinPokerGameRepository,
    private readonly matchRepository: MinPokerMatchRepository,
    private readonly participationRepository: MinPokerParticipationRepository,
    private readonly gamePolicy: MinPokerGamePolicy,
    private readonly gameOperationLock: MinPokerGameOperationLock,
    private readonly roomSystem: MinPokerRoomSystem,
  ) {}

  public async onModuleInit(): Promise<void> {
    this.accountDeletionService.registerCleanup('minpoker', (userId: string, requestId: string) =>
      this.deleteUserResources(userId, requestId),
    );
    const recoveryRequestId: string = crypto.randomUUID();
    const games: MinPokerGameEntity[] = await this.gameRepository.findAll(recoveryRequestId);
    for (const game of games) {
      if (game.status !== MinPokerGameStatus.Active) {
        continue;
      }
      if (!game.confirmedState) {
        throw new Error(`Active minPoker tournament ${game.id} has no confirmed state`);
      }
      await this.gameRepository.updateStatus(
        game.id,
        MinPokerGameStatus.Paused,
        MinPokerGameStatus.Active,
        recoveryRequestId,
      );
    }
  }

  public onModuleDestroy(): void {
    for (const matchId of [...this.runoutTimers.keys()]) {
      this.clearRunoutTimer(matchId);
    }
  }

  public setRunoutUpdateHandler(handler: (event: MinPokerUpdatedEvent) => Promise<void>): void {
    this.runoutUpdateHandler = handler;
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
      this.clearRunoutTimer(gameId);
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
    return await this.gameOperationLock.runExclusive(command.matchId, () =>
      this.executeJoinCommand(clientSocket, command),
    );
  }

  public async handleBetActionCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerBetActionCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const event: MinPokerUpdatedEvent = await this.gameOperationLock.runExclusive(command.matchId, () =>
      this.executeBetActionCommand(clientSocket, command),
    );
    this.updateRunoutTimer(event);
    return event;
  }

  private async executeBetActionCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerBetActionCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const principalKey: string = this.resolvePrincipalKey(clientSocket);
    if (this.roomSystem.getPlayerRoomName(clientSocket) !== command.matchId) {
      throw new ForbiddenException('Join the game before acting');
    }

    const receiptKey: string = `${command.matchId}:${command.correlationId}`;
    const receipt = this.betActionReceipts.get(receiptKey);
    if (receipt) {
      if (receipt.principalKey !== principalKey || !this.hasSameBetAction(receipt.command, command)) {
        throw new ConflictException('The command identifier was already used for a different poker action');
      }
      return receipt.event;
    }

    const match: MinPokerGame = await this.findOrCreateMatch(command.matchId, command.correlationId);
    const player: MinPokerPlayer | null = match.findParticipantByPrincipalKey(principalKey);
    if (!player || !match.isPlayer(player.id)) {
      throw new ForbiddenException('Only a seated participant can act');
    }
    const updatedMatch: MinPokerGame = this.copyMatch(match);
    const storedDeck = this.deckRepository.findOne(command.matchId);
    if (!storedDeck) {
      throw new ConflictException('The active hand deck is unavailable');
    }
    const deck: MinPokerDeck = storedDeck.clone();
    updatedMatch.act(player.id, command.handId, command.turnId, command.action, command.totalBet, deck);
    if (updatedMatch.bettingStreet === MinPokerBettingStreet.Complete) {
      await this.persistCompletedHand(updatedMatch, command.correlationId);
    }
    this.matchRepository.save(updatedMatch);
    this.deckRepository.save(command.matchId, deck);
    const event: MinPokerUpdatedEvent = this.toUpdatedEvent(updatedMatch);

    this.betActionReceipts.set(receiptKey, { command: { ...command }, event, principalKey });
    if (this.betActionReceipts.size > 5000) {
      const oldestReceiptKey: string | undefined = this.betActionReceipts.keys().next().value;
      if (oldestReceiptKey) {
        this.betActionReceipts.delete(oldestReceiptKey);
      }
    }
    return event;
  }

  private async executeRunoutStep(
    matchId: string,
    handId: string,
    turnId: number,
    generation: number,
  ): Promise<MinPokerUpdatedEvent | null> {
    const timer = this.runoutTimers.get(matchId);
    if (!timer || timer.generation !== generation) {
      return null;
    }

    this.runoutTimers.delete(matchId);
    const match: MinPokerGame | null = this.matchRepository.findOne(matchId);
    if (
      !match ||
      match.status !== MinPokerGameStatus.Active ||
      match.handId !== handId ||
      match.turnId !== turnId ||
      match.bettingStreet !== MinPokerBettingStreet.Runout
    ) {
      return null;
    }

    const updatedMatch: MinPokerGame = this.copyMatch(match);
    const storedDeck: MinPokerDeck | null = this.deckRepository.findOne(matchId);
    if (!storedDeck) {
      throw new ConflictException('The active hand deck is unavailable');
    }
    const deck: MinPokerDeck = storedDeck.clone();
    updatedMatch.advanceRunout(deck);
    if (updatedMatch.bettingStreet === MinPokerBettingStreet.Complete) {
      await this.persistCompletedHand(updatedMatch, crypto.randomUUID());
    }
    this.matchRepository.save(updatedMatch);
    this.deckRepository.save(matchId, deck);
    return this.toUpdatedEvent(updatedMatch);
  }

  private async advanceRunoutTimer(matchId: string, handId: string, turnId: number, generation: number): Promise<void> {
    let event: MinPokerUpdatedEvent | null;
    try {
      event = await this.gameOperationLock.runExclusive(matchId, () =>
        this.executeRunoutStep(matchId, handId, turnId, generation),
      );
    } catch (error: unknown) {
      this.logger.error(
        `Unable to advance minPoker all-in runout for ${matchId}: ${error instanceof Error ? error.message : String(error)}`,
      );
      let pausedEvent: MinPokerUpdatedEvent | null;
      try {
        pausedEvent = await this.gameOperationLock.runExclusive(matchId, () =>
          this.pauseFailedRunout(matchId, handId, turnId),
        );
      } catch (pauseError: unknown) {
        this.logger.error(
          `Unable to pause minPoker all-in runout for ${matchId}: ${
            pauseError instanceof Error ? pauseError.message : String(pauseError)
          }`,
        );
        return;
      }

      if (pausedEvent) {
        try {
          await this.publishRunoutUpdate(pausedEvent);
        } catch (publishError: unknown) {
          this.logger.error(
            `Unable to publish paused minPoker all-in runout for ${matchId}: ${
              publishError instanceof Error ? publishError.message : String(publishError)
            }`,
          );
        }
      }
      return;
    }

    if (event) {
      this.updateRunoutTimer(event);
      try {
        await this.publishRunoutUpdate(event);
      } catch (error: unknown) {
        this.logger.error(
          `Unable to publish minPoker all-in runout update for ${matchId}: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
  }

  private async pauseFailedRunout(
    matchId: string,
    handId: string,
    turnId: number,
  ): Promise<MinPokerUpdatedEvent | null> {
    const match: MinPokerGame | null = this.matchRepository.findOne(matchId);
    if (
      !match ||
      match.status !== MinPokerGameStatus.Active ||
      match.handId !== handId ||
      match.turnId !== turnId ||
      match.bettingStreet !== MinPokerBettingStreet.Runout
    ) {
      return null;
    }

    const pausedMatch: MinPokerGame = this.copyMatch(match);
    pausedMatch.pause();
    await this.gameRepository.updateStatus(
      pausedMatch.id,
      MinPokerGameStatus.Paused,
      MinPokerGameStatus.Active,
      crypto.randomUUID(),
    );
    this.matchRepository.save(pausedMatch);
    this.clearRunoutTimer(matchId);
    return this.toUpdatedEvent(pausedMatch);
  }

  private async publishRunoutUpdate(event: MinPokerUpdatedEvent): Promise<void> {
    if (!this.runoutUpdateHandler) {
      throw new Error('The minPoker runout update handler is unavailable');
    }
    await this.runoutUpdateHandler(event);
  }

  private updateRunoutTimer(event: MinPokerUpdatedEvent): void {
    const match: MinPokerGame | null = this.matchRepository.findOne(event.matchId);
    if (!match || match.bettingStreet !== MinPokerBettingStreet.Runout || match.status !== MinPokerGameStatus.Active) {
      this.clearRunoutTimer(event.matchId);
      return;
    }
    if (!match.handId) {
      throw new Error('An active minPoker runout is missing its hand identifier');
    }

    const currentTimer = this.runoutTimers.get(event.matchId);
    if (currentTimer?.handId === match.handId && currentTimer.turnId === match.turnId) {
      return;
    }
    this.clearRunoutTimer(event.matchId);
    const generation: number = ++this.runoutGeneration;
    const handId: string = match.handId;
    const turnId: number = match.turnId;
    const timer: ReturnType<typeof setTimeout> = setTimeout(
      () => void this.advanceRunoutTimer(event.matchId, handId, turnId, generation),
      match.getRunoutRemainingMs(),
    );
    this.runoutTimers.set(event.matchId, { timer, generation, handId, turnId });
  }

  private clearRunoutTimer(matchId: string): void {
    const timer = this.runoutTimers.get(matchId);
    if (!timer) {
      return;
    }
    clearTimeout(timer.timer);
    this.runoutTimers.delete(matchId);
  }

  private async persistCompletedHand(match: MinPokerGame, correlationId: string): Promise<void> {
    const exitedParticipations: MinPokerPlayer[] = this.finalizePendingExits(match);
    const confirmedState: MinPokerConfirmedState = this.toConfirmedState(match);
    match.confirmedStateVersion = await this.gameRepository.saveConfirmedState(
      match.id,
      confirmedState,
      match.confirmedStateVersion,
      correlationId,
    );
    match.confirmedState = confirmedState;
    for (const exitedPlayer of exitedParticipations) {
      await this.participationRepository.delete(match.id, exitedPlayer.id);
    }
  }

  private async executeJoinCommand(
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
    const existingParticipant: MinPokerPlayer | null = match.findParticipantByPrincipalKey(principalKey);
    if (existingParticipant?.exitReason) {
      throw new ConflictException('A participant who has exited cannot rejoin as a player');
    }
    if (
      match.status !== MinPokerGameStatus.Waiting &&
      match.status !== MinPokerGameStatus.Active &&
      match.status !== MinPokerGameStatus.Paused
    ) {
      throw new ForbiddenException('Joining a finished tournament is not available');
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
    const event: MinPokerUpdatedEvent | null = await this.gameOperationLock.runExclusive(command.matchId, () =>
      this.executeLeaveCommand(clientSocket, command),
    );
    if (event) {
      this.updateRunoutTimer(event);
    }
    return event;
  }

  private async executeLeaveCommand(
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

    const updatedMatch: MinPokerGame = this.copyMatch(match);
    const participant: MinPokerPlayer | null = updatedMatch.findParticipantByPrincipalKey(principalKey);
    let exitedParticipations: MinPokerPlayer[] = [];
    if (participant && participant.seat >= 0 && updatedMatch.bettingStreet !== MinPokerBettingStreet.Complete) {
      const storedDeck: MinPokerDeck | null = this.deckRepository.findOne(command.matchId);
      if (!storedDeck) {
        throw new ConflictException('The active hand deck is unavailable');
      }
      const deck: MinPokerDeck = storedDeck.clone();
      const handCompleted: boolean = updatedMatch.requestPlayerExit(participant.id, deck, 'voluntary');
      this.deckRepository.save(command.matchId, deck);
      if (handCompleted) {
        exitedParticipations = this.finalizePendingExits(updatedMatch);
        const confirmedState: MinPokerConfirmedState = this.toConfirmedState(updatedMatch);
        updatedMatch.confirmedStateVersion = await this.gameRepository.saveConfirmedState(
          updatedMatch.id,
          confirmedState,
          updatedMatch.confirmedStateVersion,
          command.correlationId,
        );
        updatedMatch.confirmedState = confirmedState;
        for (const exitedPlayer of exitedParticipations) {
          await this.participationRepository.delete(updatedMatch.id, exitedPlayer.id);
        }
      } else {
        await this.persistPendingExit(updatedMatch, participant.id, command.correlationId, 'voluntary');
      }
    } else {
      if (participant && participant.seat >= 0) {
        exitedParticipations = [participant];
        participant.exitReason = 'voluntary';
        this.recordPlayerExits(updatedMatch, exitedParticipations);
        if (updatedMatch.confirmedState) {
          updatedMatch.confirmedStateVersion = await this.gameRepository.saveConfirmedState(
            updatedMatch.id,
            updatedMatch.confirmedState,
            updatedMatch.confirmedStateVersion,
            command.correlationId,
          );
        }
      } else {
        updatedMatch.removePlayer(participation.participantId);
      }
      await this.participationRepository.delete(command.matchId, participation.participantId);
    }

    clientSocket.data.participantId = undefined;
    this.matchRepository.save(updatedMatch);
    if (clientSocket.data.accountId !== updatedMatch.creatorId) {
      this.roomSystem.removePlayerFromRoom(clientSocket, command.matchId);
    }
    return this.toUpdatedEvent(updatedMatch);
  }

  public async handleManageParticipantCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerManageParticipantCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const event: MinPokerUpdatedEvent = await this.gameOperationLock.runExclusive(command.matchId, () =>
      this.executeManageParticipantCommand(clientSocket, command),
    );
    this.updateRunoutTimer(event);
    return event;
  }

  private async executeManageParticipantCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerManageParticipantCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const gameEntity: MinPokerGameEntity = await this.gameRepository.findOne(command.matchId, command.correlationId);
    if (!this.gamePolicy.manage(clientSocket.data.accountId, gameEntity.creator.id)) {
      throw new ForbiddenException('Only the game creator can manage participants');
    }

    const match: MinPokerGame = await this.findOrCreateMatch(command.matchId, command.correlationId);
    const updatedMatch: MinPokerGame = this.copyMatch(match);
    const target: MinPokerPlayer | null =
      updatedMatch.players
        .concat(updatedMatch.departedPlayers, [...updatedMatch.observers.values()])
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
      await this.applyManagedExit(updatedMatch, target, ban.participantId, command.correlationId);
      this.roomSystem.disconnectPlayerById(ban.principalKey);
    } else {
      const participation: MinPokerParticipationEntity | null = await this.participationRepository.delete(
        command.matchId,
        command.participantId,
      );
      if (!participation) {
        throw new NotFoundException('Participant not found');
      }
      await this.applyManagedExit(updatedMatch, target, participation.participantId, command.correlationId);
      this.roomSystem.disconnectPlayerById(participation.principalKey);
    }

    this.matchRepository.save(updatedMatch);
    return this.toUpdatedEvent(updatedMatch);
  }

  public async handleSyncCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerSyncCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const match: MinPokerGame = await this.findOrCreateMatch(command.matchId, command.correlationId);
    const principalKey: string = this.resolvePrincipalKey(clientSocket);
    const participant: MinPokerPlayer | null = match.findParticipantByPrincipalKey(principalKey);
    if (!participant && !this.gamePolicy.manage(clientSocket.data.accountId, match.creatorId)) {
      throw new ForbiddenException('Only a game participant or creator can synchronize this lobby');
    }

    if (this.roomSystem.getPlayerRoomName(clientSocket) !== command.matchId) {
      this.roomSystem.removePlayerFromAllRooms(clientSocket);
      this.roomSystem.addPlayerToRoom(clientSocket, command.matchId);
    }
    clientSocket.data.participantId = participant?.id;
    return this.toUpdatedEvent(match);
  }

  public async toUpdatedEventForSocket(matchId: string, clientSocket: MinPokerSocket): Promise<MinPokerUpdatedEvent> {
    const match: MinPokerGame = await this.findOrCreateMatch(matchId, '');
    const event: MinPokerUpdatedEvent = this.toUpdatedEvent(match);
    event.isOwner = this.gamePolicy.manage(clientSocket.data.accountId, match.creatorId);
    event.ownParticipantId = match.findParticipantByPrincipalKey(this.resolvePrincipalKey(clientSocket))?.id ?? null;
    const ownPlayer: MinPokerPlayer | null = event.ownParticipantId
      ? (match.players.find((player) => player?.id === event.ownParticipantId) ?? null)
      : null;
    event.hand = ownPlayer ? [...ownPlayer.hand] : [];
    if (ownPlayer && ownPlayer.seat === match.currentTurnSeat && match.handId) {
      const actionOptions = match.getActionOptions(ownPlayer.id);
      event.callAmount = actionOptions.callAmount;
      event.legalActions = actionOptions.legalActions;
      event.maxBet = actionOptions.maxBet;
      event.minBet = actionOptions.minBet;
      event.minRaiseTo = actionOptions.minRaiseTo;
    } else {
      event.callAmount = 0;
      event.legalActions = [];
      event.maxBet = 0;
      event.minBet = 0;
      event.minRaiseTo = match.currentBet + match.lastFullRaise;
    }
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
    return await this.gameOperationLock.runExclusive(command.matchId, () =>
      this.executeSeatCommand(clientSocket, command),
    );
  }

  private async executeSeatCommand(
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

  public async handlePauseCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerPauseCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const event: MinPokerUpdatedEvent = await this.gameOperationLock.runExclusive(command.matchId, () =>
      this.executePauseCommand(clientSocket, command),
    );
    this.updateRunoutTimer(event);
    return event;
  }

  private async executePauseCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerPauseCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const gameEntity: MinPokerGameEntity = await this.gameRepository.findOne(command.matchId, command.correlationId);
    if (!this.gamePolicy.manage(clientSocket.data.accountId, gameEntity.creator.id)) {
      throw new ForbiddenException('Only the game creator can pause the tournament');
    }

    const match: MinPokerGame = await this.findOrCreateMatch(command.matchId, command.correlationId);
    const pausedMatch: MinPokerGame = this.copyMatch(match);
    pausedMatch.pause();
    await this.gameRepository.updateStatus(
      pausedMatch.id,
      MinPokerGameStatus.Paused,
      MinPokerGameStatus.Active,
      command.correlationId,
    );
    this.matchRepository.save(pausedMatch);
    return this.toUpdatedEvent(pausedMatch);
  }

  public async handleResumeCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerResumeCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const event: MinPokerUpdatedEvent = await this.gameOperationLock.runExclusive(command.matchId, () =>
      this.executeResumeCommand(clientSocket, command),
    );
    this.updateRunoutTimer(event);
    return event;
  }

  private async executeResumeCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerResumeCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const gameEntity: MinPokerGameEntity = await this.gameRepository.findOne(command.matchId, command.correlationId);
    if (!this.gamePolicy.manage(clientSocket.data.accountId, gameEntity.creator.id)) {
      throw new ForbiddenException('Only the game creator can resume the tournament');
    }

    const match: MinPokerGame = await this.findOrCreateMatch(command.matchId, command.correlationId);
    const resumedMatch: MinPokerGame = this.copyMatch(match);
    let recoveredDeck: MinPokerDeck | null = null;
    if (resumedMatch.handId === null) {
      recoveredDeck = new MinPokerDeck();
      recoveredDeck.shuffle((maxExclusive: number) => randomInt(maxExclusive));
      resumedMatch.startRecoveredFirstHand(recoveredDeck);
    } else {
      resumedMatch.resume();
    }
    await this.gameRepository.updateStatus(
      resumedMatch.id,
      MinPokerGameStatus.Active,
      MinPokerGameStatus.Paused,
      command.correlationId,
    );
    if (recoveredDeck) {
      this.deckRepository.save(resumedMatch.id, recoveredDeck);
    }
    this.matchRepository.save(resumedMatch);
    return this.toUpdatedEvent(resumedMatch);
  }

  public async handleStartCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerStartCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const event: MinPokerUpdatedEvent = await this.gameOperationLock.runExclusive(command.matchId, () =>
      this.executeStartCommand(clientSocket, command),
    );
    this.updateRunoutTimer(event);
    return event;
  }

  private async executeStartCommand(
    clientSocket: MinPokerSocket,
    command: MinPokerStartCommand,
  ): Promise<MinPokerUpdatedEvent> {
    const gameEntity: MinPokerGameEntity = await this.gameRepository.findOne(command.matchId, command.correlationId);
    if (!this.gamePolicy.manage(clientSocket.data.accountId, gameEntity.creator.id)) {
      throw new ForbiddenException('Only the game creator can start the tournament');
    }

    const match: MinPokerGame = await this.findOrCreateMatch(command.matchId, command.correlationId);
    const connectedPlayerCount: number = match.players.filter(
      (player: MinPokerPlayer | null) =>
        player !== null && this.roomSystem.hasActiveConnection(player.principalKey, match.id),
    ).length;
    if (connectedPlayerCount < 2) {
      throw new ForbiddenException('At least 2 connected seated players are required to start');
    }

    const startedMatch: MinPokerGame = this.copyMatch(match);
    startedMatch.dealerDraw = [];
    startedMatch.board = [];
    const dealerDrawDeck: MinPokerDeck = new MinPokerDeck();
    dealerDrawDeck.shuffle((maxExclusive: number) => randomInt(maxExclusive));
    const handDeck: MinPokerDeck = new MinPokerDeck();
    handDeck.shuffle((maxExclusive: number) => randomInt(maxExclusive));
    startedMatch.start(dealerDrawDeck, handDeck);

    const confirmedState: MinPokerConfirmedState = new MinPokerConfirmedState({
      activeTimeMs: 0,
      blindLevel: 1,
      completedHands: 0,
      dealerSeat: startedMatch.dealerSeat,
      dealerDraw: startedMatch.dealerDraw.map((draw) => ({ ...draw })),
      players: startedMatch.players
        .filter((player): player is MinPokerPlayer => player !== null)
        .map((player: MinPokerPlayer) => ({
          participantId: player.id,
          seat: player.seat,
          stack: 1000,
          placement: null,
          exitReason: null,
        })),
      removedChips: 0,
    });
    startedMatch.confirmedStateVersion = await this.gameRepository.startTournament(
      startedMatch.id,
      confirmedState,
      match.confirmedStateVersion,
      command.correlationId,
    );
    startedMatch.confirmedState = confirmedState;
    this.deckRepository.save(startedMatch.id, handDeck);
    this.matchRepository.save(startedMatch);
    return this.toUpdatedEvent(startedMatch);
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
    const exitedParticipantIds: Set<string> = new Set(
      match.confirmedState?.players
        .filter((playerState) => typeof playerState.exitReason === 'string')
        .map((playerState) => playerState.participantId) ?? [],
    );
    const participations: MinPokerParticipationEntity[] = await this.participationRepository.findAllByGameId(matchId);
    for (const participation of participations) {
      if (exitedParticipantIds.has(participation.participantId)) {
        await this.participationRepository.delete(matchId, participation.participantId);
        continue;
      }
      match.addObserver(participation.participantId, participation.name, participation.principalKey);
      if (participation.seat !== null) {
        const observer: MinPokerPlayer | undefined = match.observers.get(participation.participantId);
        if (observer) {
          match.seatPlayer(observer, participation.seat);
        }
      }
    }
    if (match.confirmedState) {
      for (const playerState of match.confirmedState.players) {
        const player: MinPokerPlayer | null =
          match.players.find((existingPlayer) => existingPlayer?.id === playerState.participantId) ?? null;
        if (player) {
          player.stack = playerState.stack;
        }
      }
      match.dealerSeat = match.confirmedState.dealerSeat;
      match.dealerDraw = match.confirmedState.dealerDraw.map((draw) => ({ ...draw }));
      match.activeTimeMs = match.confirmedState.activeTimeMs;
      match.blindLevel = match.confirmedState.blindLevel;
      for (const playerState of match.confirmedState.players) {
        if (playerState.exitReason?.endsWith('_pending')) {
          playerState.exitReason = this.getFinalExitReason(playerState.exitReason);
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

  private hasSameBetAction(left: MinPokerBetActionCommand, right: MinPokerBetActionCommand): boolean {
    return (
      left.action === right.action &&
      left.handId === right.handId &&
      left.matchId === right.matchId &&
      left.totalBet === right.totalBet &&
      left.turnId === right.turnId
    );
  }

  private toConfirmedState(match: MinPokerGame): MinPokerConfirmedState {
    const currentPlayers: MinPokerPlayer[] = match.players.filter(
      (player): player is MinPokerPlayer => player !== null,
    );
    const currentPlayerIds: Set<string> = new Set(currentPlayers.map((player) => player.id));
    const exitedPlayers: MinPokerConfirmedState['players'] =
      match.confirmedState?.players
        .filter((player) => !currentPlayerIds.has(player.participantId) && typeof player.exitReason === 'string')
        .map((player) => ({
          ...player,
          exitReason: this.getFinalExitReason(player.exitReason),
        })) ?? [];
    return new MinPokerConfirmedState({
      activeTimeMs: match.getActiveTimeMs(),
      blindLevel: match.blindLevel,
      completedHands: (match.confirmedState?.completedHands ?? 0) + 1,
      dealerDraw: match.dealerDraw.map((draw) => ({ ...draw })),
      dealerSeat: match.dealerSeat,
      players: [
        ...currentPlayers.map((player: MinPokerPlayer) => ({
          participantId: player.id,
          seat: player.seat,
          stack: player.stack,
          placement:
            match.confirmedState?.players.find((savedPlayer) => savedPlayer.participantId === player.id)?.placement ??
            null,
          exitReason:
            player.exitReason ??
            match.confirmedState?.players.find((savedPlayer) => savedPlayer.participantId === player.id)?.exitReason ??
            null,
        })),
        ...exitedPlayers,
      ],
      removedChips: match.confirmedState?.removedChips ?? 0,
      schemaVersion: match.confirmedState?.schemaVersion ?? 1,
    });
  }

  private async persistPendingExit(
    match: MinPokerGame,
    participantId: string,
    correlationId: string,
    exitReason: 'voluntary' | 'removed',
  ): Promise<void> {
    if (!match.confirmedState) {
      throw new ConflictException('The active tournament has no confirmed state');
    }
    const confirmedState: MinPokerConfirmedState = new MinPokerConfirmedState({
      ...match.confirmedState,
      players: match.confirmedState.players.map((player) =>
        player.participantId === participantId ? { ...player, exitReason: `${exitReason}_pending` } : player,
      ),
    });
    match.confirmedStateVersion = await this.gameRepository.saveConfirmedState(
      match.id,
      confirmedState,
      match.confirmedStateVersion,
      correlationId,
    );
    match.confirmedState = confirmedState;
  }

  private finalizePendingExits(match: MinPokerGame): MinPokerPlayer[] {
    const exitingPlayers: MinPokerPlayer[] = [
      ...match.players.filter(
        (player): player is MinPokerPlayer => player !== null && player.exitReason?.endsWith('_pending') === true,
      ),
      ...match.departedPlayers.filter((player) => player.exitReason?.endsWith('_pending') === true),
    ];
    this.recordPlayerExits(match, exitingPlayers);
    return exitingPlayers;
  }

  private recordPlayerExits(match: MinPokerGame, exitingPlayers: MinPokerPlayer[]): void {
    const exitingIds: Set<string> = new Set(exitingPlayers.map((player) => player.id));
    const remainingPlayerCount: number = match.players.filter(
      (player): player is MinPokerPlayer => player !== null && !exitingIds.has(player.id),
    ).length;
    if (match.confirmedState) {
      const players: MinPokerConfirmedState['players'] = match.confirmedState.players.map((player) => ({ ...player }));
      for (const exitingPlayer of exitingPlayers) {
        const savedPlayer = players.find((player) => player.participantId === exitingPlayer.id);
        if (savedPlayer) {
          savedPlayer.stack = exitingPlayer.stack;
          savedPlayer.placement = remainingPlayerCount > 0 ? remainingPlayerCount + 1 : null;
          savedPlayer.exitReason = this.getFinalExitReason(exitingPlayer.exitReason);
        }
      }
      match.confirmedState = new MinPokerConfirmedState({
        ...match.confirmedState,
        players,
        removedChips:
          match.confirmedState.removedChips + exitingPlayers.reduce((chips, player) => chips + player.stack, 0),
      });
    }
    for (const exitingPlayer of exitingPlayers) {
      match.removePlayer(exitingPlayer.id);
    }
  }

  private getFinalExitReason(exitReason: string | null): string | null {
    if (!exitReason) {
      return null;
    }

    return exitReason.endsWith('_pending') ? exitReason.slice(0, -'_pending'.length) : exitReason;
  }

  private async applyManagedExit(
    match: MinPokerGame,
    participant: MinPokerPlayer | null,
    participantId: string,
    correlationId: string,
  ): Promise<void> {
    if (!participant || participant.seat < 0) {
      match.removePlayer(participantId);
      return;
    }

    if (match.bettingStreet !== MinPokerBettingStreet.Complete) {
      const storedDeck: MinPokerDeck | null = this.deckRepository.findOne(match.id);
      if (!storedDeck) {
        throw new ConflictException('The active hand deck is unavailable');
      }

      const deck: MinPokerDeck = storedDeck.clone();
      const handCompleted: boolean = match.requestPlayerExit(participant.id, deck, 'removed');
      this.deckRepository.save(match.id, deck);
      if (handCompleted) {
        const exitedPlayers: MinPokerPlayer[] = this.finalizePendingExits(match);
        const confirmedState: MinPokerConfirmedState = this.toConfirmedState(match);
        match.confirmedStateVersion = await this.gameRepository.saveConfirmedState(
          match.id,
          confirmedState,
          match.confirmedStateVersion,
          correlationId,
        );
        match.confirmedState = confirmedState;
        for (const exitedPlayer of exitedPlayers) {
          await this.participationRepository.delete(match.id, exitedPlayer.id);
        }
      } else {
        await this.persistPendingExit(match, participant.id, correlationId, 'removed');
      }
      return;
    }

    participant.exitReason = 'removed';
    this.recordPlayerExits(match, [participant]);
    if (match.confirmedState) {
      match.confirmedStateVersion = await this.gameRepository.saveConfirmedState(
        match.id,
        match.confirmedState,
        match.confirmedStateVersion,
        correlationId,
      );
    }
  }

  private toUpdatedEvent(match: MinPokerGame): MinPokerUpdatedEvent {
    const connectedPlayerIds: Set<string> = new Set<string>();
    for (const player of match.players) {
      if (player && this.roomSystem.hasActiveConnection(player.principalKey, match.id)) {
        connectedPlayerIds.add(player.principalKey);
      }
    }
    for (const player of match.observers.values()) {
      if (this.roomSystem.hasActiveConnection(player.principalKey, match.id)) {
        connectedPlayerIds.add(player.principalKey);
      }
    }
    return MinPokerDomainMapper.toUpdatedEvent(match, connectedPlayerIds);
  }

  private copyMatch(match: MinPokerGame): MinPokerGame {
    return new MinPokerGame({
      ...match,
      players: match.players.map((player) => (player ? new MinPokerPlayer(player) : null)),
      departedPlayers: match.departedPlayers.map((player) => new MinPokerPlayer(player)),
      observers: new Map([...match.observers].map(([id, player]) => [id, new MinPokerPlayer(player)])),
      dealerDraw: match.dealerDraw.map((draw) => ({ ...draw })),
      board: [...match.board],
      revealedHands: match.revealedHands.map((hand) => ({ ...hand, cards: [...hand.cards] })),
    });
  }
}
