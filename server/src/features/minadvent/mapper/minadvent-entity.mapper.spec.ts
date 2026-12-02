import { MinAdventCalendarEntity } from '../models/entities/minadvent-calendar.entity';
import { MinAdventCalendarStatus } from '../models/enums/minadvent-calendar-status.enum';
import { MinAdventEntityMapper } from './minadvent-entity.mapper';

describe('MinAdventEntityMapper', () => {
  describe('toDomain()', () => {
    it.each(Object.values(MinAdventCalendarStatus))('preserves the persisted %s status for old calendars', (status) => {
      const calendar = Object.assign(new MinAdventCalendarEntity(), {
        year: 1901,
        status,
        doors: [],
      });

      expect(MinAdventEntityMapper.toDomain(calendar).status).toBe(status);
    });
  });
});
