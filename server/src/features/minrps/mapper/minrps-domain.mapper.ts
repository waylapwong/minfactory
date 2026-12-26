import { MinRpsGame } from '../models/domains/minrps-game.js';
import { MinRpsGameDto } from '../models/dtos/minrps-game.dto.js';
import { MinRpsPlayResultDto } from '../models/dtos/minrps-play-result.dto.js';
import { MinRpsGameEntity } from '../models/entities/minrps-game.entity.js';
import { MinRpsResult } from '../models/enums/minrps-game-result.enum.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatch } from '../models/domains/minrps-match.js';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum.js';
import { MinRpsMatchState } from '../models/payloads/minrps-match-state.js';

export class MinRpsDomainMapper {
  public static toDto(domain: MinRpsGame): MinRpsGameDto {
    const dto: MinRpsGameDto = new MinRpsGameDto();

    dto.createdAt = domain.createdAt;
    dto.id = domain.id;
    dto.name = domain.name;
    dto.observerCount = domain.observers.size;
    dto.playerCount = (domain.player1.id === '' ? 0 : 1) + (domain.player2.id === '' ? 0 : 1);

    return dto;
  }

  public static toEntity(domain: MinRpsGame): MinRpsGameEntity {
    const entity: MinRpsGameEntity = new MinRpsGameEntity();

    entity.createdAt = domain.createdAt;
    entity.id = domain.id;
    entity.name = domain.name;

    return entity;
  }

  public static toMatchState(domain: MinRpsMatch): MinRpsMatchState {
    return new MinRpsMatchState({
      matchId: domain.id,
      encounterId: domain.encounterId,
      phase: domain.phase,
      roundNumber: domain.roundNumber,
      observers: Array.from(domain.observers.keys()),
      seats: [
        {
          playerId: domain.player1.id,
          occupied: domain.player1.id !== '',
          confirmed: domain.player1.move !== MinRpsMove.None,
          move: domain.player1.move,
        },
        {
          playerId: domain.player2.id,
          occupied: domain.player2.id !== '',
          confirmed: domain.player2.move !== MinRpsMove.None,
          move: domain.player2.move,
        },
      ],
      result: domain.result,
      history: domain.resultHistory,
    });
  }

  public static toPlayResultDto(domain: MinRpsGame): MinRpsPlayResultDto {
    const dto: MinRpsPlayResultDto = new MinRpsPlayResultDto();

    dto.player1Move = domain.player1.move;
    dto.player2Move = domain.player2.move;
    dto.result = MinRpsResult.None;

    return dto;
  }
}
