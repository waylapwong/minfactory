import { LoggerService } from '../../../core/logging/services/logger.service';
import { MinPokerGame } from '../models/domains/minpoker-game';
import { MinPokerMatch } from '../models/domains/minpoker-match';
import { MinPokerMatchObserver } from '../models/domains/minpoker-match-observer';
import { MinPokerMatchPlayer } from '../models/domains/minpoker-match-player';
import { MinPokerGameSeatVm, MinPokerGameVm } from '../models/viewmodels/minpoker-game.vm';
import { MinPokerPublicGameVm } from '../models/viewmodels/minpoker-public-game.vm';
import { MinPokerPublicGamesVm } from '../models/viewmodels/minpoker-public-games.vm';

export class MinPokerDomainMapper {
  private static readonly logger: LoggerService = new LoggerService(MinPokerDomainMapper.name);

  public static domainToGameViewModel(domain: MinPokerMatch): MinPokerGameVm {
    MinPokerDomainMapper.logger.debug('START domainToGameViewModel()');
    try {
      const viewModel: MinPokerGameVm = new MinPokerGameVm();

      viewModel.bigBlind = domain.bigBlind;
      viewModel.bettingStreet = domain.bettingStreet;
      viewModel.activeTimeMs = domain.activeTimeMs;
      viewModel.bannedParticipants = domain.bannedParticipants.map((participant) => ({ ...participant }));
      viewModel.board = [...domain.board];
      viewModel.callAmount = domain.callAmount;
      viewModel.bigBlindSeat = domain.bigBlindSeat;
      viewModel.blindLevel = domain.blindLevel;
      viewModel.blindLevelRemainingMs = domain.blindLevelRemainingMs;
      viewModel.dealerDraw = domain.dealerDraw.map((draw) => ({ ...draw }));
      viewModel.dealerSeat = domain.dealerSeat;
      viewModel.currentBet = domain.currentBet;
      viewModel.currentTurnSeat = domain.currentTurnSeat;
      viewModel.gameId = domain.id;
      viewModel.gameName = domain.name;
      viewModel.hand = [...domain.hand];
      viewModel.handId = domain.handId;
      viewModel.handWinnerId = domain.handWinnerId;
      viewModel.revealedHands = domain.revealedHands.map((hand) => ({ ...hand, cards: [...hand.cards] }));
      viewModel.legalActions = [...domain.legalActions];
      viewModel.lastFullRaise = domain.lastFullRaise;
      viewModel.maxBet = domain.maxBet;
      viewModel.minBet = domain.minBet;
      viewModel.minRaiseTo = domain.minRaiseTo;
      viewModel.isObserver =
        domain.ownParticipantId !== null &&
        (domain.observerIds.includes(domain.ownParticipantId) ||
          !domain.players.some((player) => player?.id === domain.ownParticipantId));
      viewModel.isOwner = domain.isOwner;
      viewModel.observers = domain.observers.map((observer: MinPokerMatchObserver) => ({ ...observer }));
      viewModel.seats = domain.players.map((player: MinPokerMatchPlayer | null): MinPokerGameSeatVm | null => {
        if (!player) {
          return null;
        }

        const seatViewModel: MinPokerGameSeatVm = new MinPokerGameSeatVm();
        seatViewModel.id = player.id;
        seatViewModel.name = player.name;
        seatViewModel.seat = player.seat;
        seatViewModel.stack = player.stack;
        seatViewModel.connected = player.connected;
        seatViewModel.bet = player.bet;
        seatViewModel.allIn = player.allIn;
        seatViewModel.folded = player.folded;
        seatViewModel.handContribution = player.handContribution;

        return seatViewModel;
      });
      viewModel.smallBlind = domain.smallBlind;
      viewModel.smallBlindSeat = domain.smallBlindSeat;
      viewModel.status = domain.status;
      viewModel.tableSize = domain.tableSize;
      viewModel.updatedAtMs = domain.updatedAtMs;
      viewModel.pot = domain.pot;
      viewModel.turnId = domain.turnId;
      viewModel.runoutRemainingMs = domain.runoutRemainingMs;

      return viewModel;
    } finally {
      MinPokerDomainMapper.logger.debug(`END domainToGameViewModel(...)`);
    }
  }

  public static toPublicGameVm(domain: MinPokerGame): MinPokerPublicGameVm {
    MinPokerDomainMapper.logger.debug(`START toPublicGameVm(domain: ${JSON.stringify(domain)})`);
    try {
      const viewModel: MinPokerPublicGameVm = new MinPokerPublicGameVm();

      viewModel.bigBlind = domain.bigBlind;
      viewModel.createdAt = domain.createdAt;
      viewModel.id = domain.id;
      viewModel.maxPlayerCount = domain.tableSize;
      viewModel.name = domain.name;
      viewModel.observerCount = domain.observerCount;
      viewModel.playerCount = domain.playerCount;
      viewModel.smallBlind = domain.smallBlind;
      viewModel.status = domain.status;

      return viewModel;
    } finally {
      MinPokerDomainMapper.logger.debug(`END toPublicGameVm(...)`);
    }
  }

  public static toPublicGamesVm(domains: MinPokerGame[]): MinPokerPublicGamesVm {
    MinPokerDomainMapper.logger.debug(`START toPublicGamesVm(domains: ${JSON.stringify(domains)})`);
    try {
      const viewModel: MinPokerPublicGamesVm = new MinPokerPublicGamesVm();

      viewModel.games = domains.map(MinPokerDomainMapper.toPublicGameVm);

      return viewModel;
    } finally {
      MinPokerDomainMapper.logger.debug(`END toPublicGamesVm(...)`);
    }
  }
}
