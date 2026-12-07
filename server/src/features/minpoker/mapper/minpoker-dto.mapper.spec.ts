import { MinPokerGame } from '../models/domains/minpoker-game.js';
import { MinPokerCreateGameDto } from '../models/dtos/minpoker-create-game.dto.js';
import { MinPokerGameVisibility } from '../models/enums/minpoker-game-visibility.enum.js';
import { MinPokerDtoMapper } from './minpoker-dto.mapper.js';

describe('MinPokerDtoMapper', () => {
  describe('toDomain()', () => {
    it('should map create DTO to domain', () => {
      const dto = new MinPokerCreateGameDto();
      dto.name = 'New Table';
      dto.visibility = MinPokerGameVisibility.Public;

      const domain: MinPokerGame = MinPokerDtoMapper.toDomain(dto);

      expect(domain).toBeDefined();
      expect(domain.name).toBe('New Table');
      expect(domain.visibility).toBe(MinPokerGameVisibility.Public);
    });
  });
});
