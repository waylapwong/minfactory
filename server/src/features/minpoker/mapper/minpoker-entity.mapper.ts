import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';

export class MinPokerEntityMapper {
  public static toDomain(entity: MinPokerGameEntity): MinPokerGame {
    const domain: MinPokerGame = new MinPokerGame();

    domain.bigBlind = entity.bigBlind;
    domain.createdAt = entity.createdAt;
    domain.creatorId = entity.creator.id;
    domain.id = entity.id;
    domain.name = entity.name;
    domain.smallBlind = entity.smallBlind;
    domain.tableSize = entity.tableSize;
    domain.visibility = entity.visibility;

    return domain;
  }
}
