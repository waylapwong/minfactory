import { MinAdventCalendar } from '../models/domains/minadvent-calendar.js';
import { MinAdventDoor } from '../models/domains/minadvent-door.js';
import { MinAdventCalendarEntity } from '../models/entities/minadvent-calendar.entity.js';
import { MinAdventDoorEntity } from '../models/entities/minadvent-door.entity.js';
import { MinAdventCalendarStatus } from '../models/enums/minadvent-calendar-status.enum.js';

export class MinAdventEntityMapper {
  public static toDomain(entity: MinAdventCalendarEntity): MinAdventCalendar {
    const domain = new MinAdventCalendar();
    domain.id = entity.id;
    domain.ownerId = entity.ownerId;
    domain.year = entity.year;
    domain.title = entity.title;
    domain.recipientName = entity.recipientName;
    domain.dedication = entity.dedication ?? null;
    domain.version = entity.version;
    domain.status = entity.status ?? MinAdventCalendarStatus.Draft;
    domain.activeToken = entity.activeToken;
    domain.createdAt = entity.createdAt;
    domain.updatedAt = entity.updatedAt;
    domain.doors = [...(entity.doors ?? [])]
      .sort((left, right) => left.day - right.day)
      .map((entityDoor) => {
        const door = new MinAdventDoor();
        door.day = entityDoor.day;
        door.status = entityDoor.status;
        door.text = entityDoor.text;
        door.openedAt = entityDoor.openedAt;
        door.reaction = entityDoor.reaction ?? null;
        return door;
      });
    return domain;
  }

  public static toDoorEntity(domain: MinAdventDoor, calendarId: string): MinAdventDoorEntity {
    const entity = new MinAdventDoorEntity();
    entity.calendarId = calendarId;
    entity.day = domain.day;
    entity.status = domain.status;
    entity.text = domain.text;
    entity.openedAt = domain.openedAt;
    entity.reaction = domain.reaction;
    return entity;
  }
}
