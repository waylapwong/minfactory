import { MinRpsPlayDto, MinRpsResult } from '../../../core/generated';
import { MinRpsGame } from '../models/domains/minrps-game';
import { MinRpsPlayer } from '../models/domains/minrps-player';
import { MinRpsMultiplayerViewModel } from '../models/viewmodels/minrps-multiplayer.viewmodel';
import { MinRpsOverviewViewModel } from '../models/viewmodels/minrps-overview.viewmodel';
import { MinRpsSingleplayerViewModel } from '../models/viewmodels/minrps-singleplayer.viewmodel';

export class MinRpsDomainMapper {
  public static domainToMultiplayerViewModel(domain: MinRpsGame, heroId: string): MinRpsMultiplayerViewModel {
    const viewModel: MinRpsMultiplayerViewModel = new MinRpsMultiplayerViewModel();

    viewModel.isObserver = heroId !== domain.player1.id && heroId !== domain.player2.id && domain.observers.has(heroId);
    const heroIsPlayer1: boolean = viewModel.isObserver || heroId !== domain.player2.id;
    const hero: MinRpsPlayer = heroIsPlayer1 ? domain.player1 : domain.player2;
    const villain: MinRpsPlayer = heroIsPlayer1 ? domain.player2 : domain.player1;

    viewModel.gameId = domain.id;
    viewModel.encounterId = domain.encounterId;
    viewModel.phase = domain.phase;
    viewModel.roundNumber = domain.roundNumber;
    viewModel.heroHasSelectedMove = hero.hasSelectedMove;
    viewModel.heroMove = hero.move;
    viewModel.heroName = hero.name;
    viewModel.heroIsWinning =
      (domain.result === MinRpsResult.Player1 && heroIsPlayer1) ||
      (domain.result === MinRpsResult.Player2 && !heroIsPlayer1);
    viewModel.resultHistory = domain.resultHistory.map((result: MinRpsResult) =>
      viewModel.isObserver ? result : this.mapResultToHeroPerspective(result, heroIsPlayer1),
    );
    viewModel.result = viewModel.isObserver
      ? domain.result
      : this.mapResultToHeroPerspective(domain.result, heroIsPlayer1);
    viewModel.villainHasSelectedMove = villain.hasSelectedMove;
    viewModel.villainMove = villain.move;
    viewModel.villainName = villain.name;
    viewModel.villainIsWinning =
      (domain.result === MinRpsResult.Player1 && !heroIsPlayer1) ||
      (domain.result === MinRpsResult.Player2 && heroIsPlayer1);

    viewModel.canReleaseSeat = !viewModel.isObserver;
    viewModel.canTakeHeroSeat = viewModel.isObserver && !domain.player1.isSeated;
    viewModel.canTakeVillainSeat = viewModel.isObserver && !domain.player2.isSeated;
    viewModel.observerCount = domain.observerCount;

    return viewModel;
  }

  public static domainToOverviewViewModel(domain: MinRpsGame): MinRpsOverviewViewModel {
    const viewModel: MinRpsOverviewViewModel = new MinRpsOverviewViewModel();

    viewModel.createdAt = domain.createdAt;
    viewModel.id = domain.id;
    viewModel.name = domain.name;
    viewModel.observerCount = domain.observerCount;
    viewModel.playerCount = domain.playerCount;

    return viewModel;
  }

  public static domainToPlayDto(domain: MinRpsGame): MinRpsPlayDto {
    const dto: MinRpsPlayDto = {
      player1Move: domain.player1.move,
    };

    return dto;
  }

  public static domainToSingleplayerViewModel(domain: MinRpsGame): MinRpsSingleplayerViewModel {
    const viewModel: MinRpsSingleplayerViewModel = new MinRpsSingleplayerViewModel();

    viewModel.player1Move = domain.player1.move;
    viewModel.player1IsWinning = domain.result === MinRpsResult.Player1;
    viewModel.player2Move = domain.player2.move;
    viewModel.player2IsWinning = domain.result === MinRpsResult.Player2;
    viewModel.result = domain.result;
    viewModel.resultHistory = [...domain.resultHistory];

    return viewModel;
  }

  private static mapResultToHeroPerspective(result: MinRpsResult, heroIsPlayer1: boolean): MinRpsResult {
    if (heroIsPlayer1 || result === MinRpsResult.Draw || result === MinRpsResult.None) {
      return result;
    }

    return result === MinRpsResult.Player1 ? MinRpsResult.Player2 : MinRpsResult.Player1;
  }
}
