import { LoggerService } from '../../../core/logging/services/logger.service';
import { MinPokerMatch } from '../models/domains/minpoker-match';
import { MinPokerMatchPlayer } from '../models/domains/minpoker-match-player';
import { MinPokerBettingStreet } from '../models/enums/minpoker-betting-street.enum';
import {
  MinPokerMatchUpdatedEvent,
  MinPokerMatchUpdatedPlayerEvent,
} from '../models/events/minpoker-match-updated.event';

export class MinPokerEventMapper {
  private static readonly logger: LoggerService = new LoggerService(MinPokerEventMapper.name);

  public static toDomain(event: MinPokerMatchUpdatedEvent): MinPokerMatch {
    MinPokerEventMapper.logger.debug('START toDomain()');
    try {
      const domain: MinPokerMatch = new MinPokerMatch();

      domain.bigBlind = event.bigBlind;
      domain.bettingStreet = event.bettingStreet ?? MinPokerBettingStreet.Complete;
      domain.activeTimeMs = event.activeTimeMs ?? 0;
      domain.bannedParticipants = event.bannedParticipants.map((participant) => ({ ...participant }));
      domain.board = [...(event.board ?? [])];
      domain.callAmount = event.callAmount ?? 0;
      domain.bigBlindSeat = event.bigBlindSeat ?? null;
      domain.blindLevel = event.blindLevel ?? 1;
      domain.blindLevelRemainingMs = event.blindLevelRemainingMs ?? 600000;
      domain.dealerDraw = (event.dealerDraw ?? []).map((draw) => ({ ...draw }));
      domain.dealerSeat = event.dealerSeat ?? null;
      domain.currentBet = event.currentBet ?? 0;
      domain.currentTurnSeat = event.currentTurnSeat ?? null;
      domain.hand = [...(event.hand ?? [])];
      domain.handId = event.handId ?? null;
      domain.handWinnerId = event.handWinnerId ?? null;
      domain.revealedHands = (event.revealedHands ?? []).map((hand) => ({ ...hand, cards: [...hand.cards] }));
      domain.legalActions = [...(event.legalActions ?? [])];
      domain.lastFullRaise = event.lastFullRaise ?? 0;
      domain.maxBet = event.maxBet ?? 0;
      domain.minBet = event.minBet ?? 0;
      domain.minRaiseTo = event.minRaiseTo ?? 0;
      domain.id = event.matchId;
      domain.isOwner = event.isOwner;
      domain.name = event.name;
      domain.observers = event.observers.map((observer) => ({ ...observer }));
      domain.observerIds = event.observers.map((observer) => observer.id);
      domain.ownParticipantId = event.ownParticipantId;
      domain.pot = event.pot ?? 0;
      domain.smallBlind = event.smallBlind;
      domain.smallBlindSeat = event.smallBlindSeat ?? null;
      domain.status = event.status;
      domain.tableSize = event.tableSize;
      domain.updatedAtMs = Date.now();
      domain.turnId = event.turnId ?? 0;
      domain.runoutRemainingMs = event.runoutRemainingMs ?? 0;

      domain.players = new Array(event.tableSize).fill(null);
      event.players.forEach((player: MinPokerMatchUpdatedPlayerEvent) => {
        domain.players[player.seat] = new MinPokerMatchPlayer({
          id: player.id,
          name: player.name,
          seat: player.seat,
          stack: player.stack,
          connected: player.connected,
          bet: player.bet ?? 0,
          allIn: player.allIn ?? false,
          folded: player.folded ?? false,
          handContribution: player.handContribution ?? 0,
        });
      });

      return domain;
    } finally {
      MinPokerEventMapper.logger.debug(`END toDomain(...)`);
    }
  }
}
