import { MinRpsGame } from '../models/domains/minrps-game.js';
import { MinRpsGameDto } from '../models/dtos/minrps-game.dto.js';
import { MinRpsPlayResultDto } from '../models/dtos/minrps-play-result.dto.js';
import { MinRpsGameEntity } from '../models/entities/minrps-game.entity.js';
import { MinRpsResult } from '../models/enums/minrps-game-result.enum.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload.js';
import { MinRpsMatch } from '../models/domains/minrps-match.js';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum.js';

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

  public static toMatchUpdatedPayload(domain: MinRpsMatch): MinRpsMatchUpdatedPayload {
    const payload: MinRpsMatchUpdatedPayload = new MinRpsMatchUpdatedPayload();

    payload.matchId = domain.id;
    payload.encounterId = domain.encounterId;
    payload.phase = domain.phase;
    payload.roundNumber = domain.roundNumber;
    payload.observers = Array.from(domain.observers.keys());
    payload.player1HasSelectedMove = domain.player1.move !== MinRpsMove.None;
    payload.player1Id = domain.player1.id;
    payload.player1IsSeated = domain.player1.id !== '';
    payload.player1Name = 'Spieler 1';
    payload.player1Move = domain.player1.move;
    payload.player2HasSelectedMove = domain.player2.move !== MinRpsMove.None;
    payload.player2Id = domain.player2.id;
    payload.player2IsSeated = domain.player2.id !== '';
    payload.player2Name = 'Spieler 2';
    payload.player2Move = domain.player2.move;
    payload.resultHistory = [...domain.resultHistory];
    payload.result = domain.phase === MinRpsMatchPhase.Result ? domain.result : MinRpsResult.None;

    return payload;
  }

  public static toPlayResultDto(domain: MinRpsGame): MinRpsPlayResultDto {
    const dto: MinRpsPlayResultDto = new MinRpsPlayResultDto();

    dto.player1Move = domain.player1.move;
    dto.player2Move = domain.player2.move;
    dto.result = MinRpsResult.None;

    return dto;
  }
}
