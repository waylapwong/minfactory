import { MinAdventCalendarEntity } from '../models/entities/minadvent-calendar.entity.js';
import { MinAdventDoorEntity } from '../models/entities/minadvent-door.entity.js';
import { MinAdventDoor } from '../models/domains/minadvent-door.js';
import { MinAdventCalendarStatus } from '../models/enums/minadvent-calendar-status.enum.js';
import { MinAdventDoorStatus } from '../models/enums/minadvent-door-status.enum.js';
import { MinAdventReaction } from '../models/enums/minadvent-reaction.enum.js';
import { MinAdventEntityMapper } from './minadvent-entity.mapper.js';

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
            reaction: MinAdventReaction.Heart,
          }),
          Object.assign(new MinAdventDoorEntity(), {
            day: 2,
            status: MinAdventDoorStatus.Opened,
            text: 'Legacy door',
            openedAt: null,
          }),
        ],
      });

      const doors = MinAdventEntityMapper.toDomain(calendar).doors;
      expect(doors.map((door) => door.openedAt)).toEqual([openedAt, null]);
      expect(doors.map((door) => door.reaction)).toEqual([MinAdventReaction.Heart, null]);
    });
  });

  describe('toDoorEntity()', () => {
    it('persists an optional reaction from the door domain model', () => {
      const door = new MinAdventDoor();
      door.day = 1;
      door.reaction = MinAdventReaction.HeartEyes;

      expect(MinAdventEntityMapper.toDoorEntity(door, 'calendar-id').reaction).toBe(MinAdventReaction.HeartEyes);
    });
  });
});
