import { MinAdventCalendarEntity } from '../models/entities/minadvent-calendar.entity';
import { MinAdventDoorEntity } from '../models/entities/minadvent-door.entity';
import { MinAdventCalendarStatus } from '../models/enums/minadvent-calendar-status.enum';
import { MinAdventDoorStatus } from '../models/enums/minadvent-door-status.enum';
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

    it('preserves a nullable opening timestamp from a door entity', () => {
      const openedAt = new Date('2026-12-01T10:15:00.000Z');
      const calendar = Object.assign(new MinAdventCalendarEntity(), {
        doors: [
          Object.assign(new MinAdventDoorEntity(), {
            day: 1,
            status: MinAdventDoorStatus.Opened,
            text: 'Surprise',
            openedAt,
          }),
          Object.assign(new MinAdventDoorEntity(), {
            day: 2,
            status: MinAdventDoorStatus.Opened,
            text: 'Legacy door',
            openedAt: null,
          }),
        ],
      });

      expect(MinAdventEntityMapper.toDomain(calendar).doors.map((door) => door.openedAt)).toEqual([openedAt, null]);
    });
  });
});
