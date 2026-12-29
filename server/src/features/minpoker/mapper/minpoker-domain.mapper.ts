import { MinFactoryUserEntity } from '../../minfactory/models/entities/minfactory-user.entity.js';
import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerGameDto } from '../models/dtos/minpoker-game.dto.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';
import { MinPokerHandDealtEvent } from '../models/events/minpoker-hand-dealt.event.js';
import { MinPokerUpdatedEvent } from '../models/events/minpoker-updated.event.js';

export class MinPokerDomainMapper {
  public static toDto(domain: MinPokerGame): MinPokerGameDto {
    const dto: MinPokerGameDto = new MinPokerGameDto();

    dto.bigBlind = domain.bigBlind;
    dto.createdAt = domain.createdAt;
    dto.id = domain.id;
    dto.name = domain.name;
    dto.observerCount = domain.observers?.size ?? 0;
    dto.playerCount = domain.getPlayerCount();
    dto.smallBlind = domain.smallBlind;
    dto.status = domain.status;
    dto.tableSize = domain.tableSize;

    return dto;
  }

  public static toEntity(domain: MinPokerGame): MinPokerGameEntity {
    const entity: MinPokerGameEntity = new MinPokerGameEntity();

    entity.bigBlind = domain.bigBlind;
    entity.confirmedState = domain.confirmedState;
    entity.confirmedStateVersion = domain.confirmedStateVersion;
    entity.createdAt = domain.createdAt;
    if (domain.creatorId) {
      const creator: MinFactoryUserEntity = new MinFactoryUserEntity();
      creator.id = domain.creatorId;
      entity.creator = creator;
    }
    entity.id = domain.id;
    entity.status = domain.status;
    entity.name = domain.name;
    entity.smallBlind = domain.smallBlind;
    entity.tableSize = domain.tableSize;

    return entity;
  }

  public static toHandDealtEvent(hand: string[]): MinPokerHandDealtEvent {
    const event: MinPokerHandDealtEvent = new MinPokerHandDealtEvent();
    event.hand = [...hand];
    return event;
  }

  public static toUpdatedEvent(
    domain: MinPokerGame,
    connectedPlayerIds: Set<string> = new Set<string>(),
  ): MinPokerUpdatedEvent {
    const event: MinPokerUpdatedEvent = new MinPokerUpdatedEvent();

    event.bigBlind = domain.bigBlind;
    event.bettingStreet = domain.bettingStreet;
    event.bannedParticipants = [];
    event.activeTimeMs = domain.getActiveTimeMs();
    event.board = [...domain.board];
    event.callAmount = 0;
    event.currentBet = domain.currentBet;
    event.currentTurnSeat = domain.currentTurnSeat;
    event.blindLevel = domain.blindLevel;
    event.blindLevelRemainingMs = domain.getBlindLevelRemainingMs();
    event.bigBlindSeat = domain.bigBlindSeat;
    event.dealerDraw = domain.dealerDraw.map((draw) => ({ ...draw }));
    event.dealerSeat = domain.dealerSeat;
    event.hand = [];
    event.handId = domain.handId;
    event.handWinnerId = domain.handWinnerId;
    event.revealedHands = domain.revealedHands.map((hand) => ({ ...hand, cards: [...hand.cards] }));
    event.isOwner = false;
    event.legalActions = [];
    event.lastFullRaise = domain.lastFullRaise;
    event.maxBet = 0;
    event.minBet = 0;
    event.minRaiseTo = domain.currentBet + domain.lastFullRaise;
    event.matchId = domain.id;
    event.name = domain.name;
    event.ownParticipantId = null;
    event.observers = [...domain.observers.values()].map((observer) => ({
      id: observer.id,
      name: observer.name,
      connected: connectedPlayerIds.has(observer.principalKey),
    }));
    event.players = domain.players
      .filter((player): player is NonNullable<typeof player> => player !== null)
      .map((player) => ({
        id: player.id,
        name: player.name,
        seat: player.seat,
        stack: player.stack,
        connected: connectedPlayerIds.has(player.principalKey),
        bet: player.bet,
        allIn: player.allIn,
        folded: player.folded,
        handContribution: player.handContribution,
      }));
    event.smallBlind = domain.smallBlind;
    event.smallBlindSeat = domain.smallBlindSeat;
    event.status = domain.status;
    event.tableSize = domain.tableSize;
    event.pot = domain.getPot();
    event.turnId = domain.turnId;
    event.runoutRemainingMs = domain.getRunoutRemainingMs();
    event.serverTimeMs = Date.now();

    return event;
  }
}
