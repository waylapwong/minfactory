import { MinRpsGame } from '../models/domains/minrps-game.js';
import { MinRpsGameEntity } from '../models/entities/minrps-game.entity.js';

export class MinRpsEntityMapper {
  public static toDomain(entity: MinRpsGameEntity): MinRpsGame {
    const domain: MinRpsGame = new MinRpsGame();

    domain.createdAt = entity.createdAt;
    domain.id = entity.id;
    domain.name = entity.name;

    return domain;
  }
}
