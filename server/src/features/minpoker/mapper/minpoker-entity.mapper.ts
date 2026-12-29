import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerConfirmedState } from '../models/domains/minpoker-confirmed-state.js';
import { MinPokerGameEntity } from '../models/entities/minpoker-game.entity.js';

export class MinPokerEntityMapper {
  public static toDomain(entity: MinPokerGameEntity): MinPokerGame {
    const domain: MinPokerGame = new MinPokerGame();

    domain.bigBlind = entity.bigBlind;
    domain.confirmedState = entity.confirmedState ? new MinPokerConfirmedState(entity.confirmedState) : null;
    domain.confirmedStateVersion = entity.confirmedStateVersion;
    domain.createdAt = entity.createdAt;
    domain.creatorId = entity.creator.id;
    domain.id = entity.id;
    domain.name = entity.name;
    domain.smallBlind = entity.smallBlind;
    domain.status = entity.status;
    domain.tableSize = entity.tableSize;

    return domain;
  }
}
