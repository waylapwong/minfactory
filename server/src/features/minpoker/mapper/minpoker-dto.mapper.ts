import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerCreateGameDto } from '../models/dtos/minpoker-create-game.dto.js';

export class MinPokerDtoMapper {
  public static toDomain(dto: MinPokerCreateGameDto): MinPokerGame {
    const domain: MinPokerGame = new MinPokerGame();

    domain.visibility = dto.visibility;
    domain.name = dto.name;

    return domain;
  }
}
