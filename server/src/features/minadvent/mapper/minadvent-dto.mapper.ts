import { MinAdventCalendar } from '../models/domains/minadvent-calendar.js';
import { MinAdventDoor } from '../models/domains/minadvent-door.js';
import { MinAdventCalendarCreateDto } from '../models/dtos/minadvent-calendar-create.dto.js';
import { MinAdventCalendarUpdateDto } from '../models/dtos/minadvent-calendar-update.dto.js';
import { MinAdventDoorStatus } from '../models/enums/minadvent-door-status.enum.js';

export class MinAdventDtoMapper {
  public static applyMetadataUpdate(dto: MinAdventCalendarUpdateDto, domain: MinAdventCalendar): MinAdventCalendar {
    return {
      ...domain,
      title: dto.title?.trim() ?? domain.title,
      recipientName: dto.recipientName?.trim() ?? domain.recipientName,
      dedication:
        dto.dedication === undefined
          ? domain.dedication
          : dto.dedication === null || dto.dedication.trim().length === 0
            ? null
            : dto.dedication,
    };
  }

  public static toDomain(dto: MinAdventCalendarCreateDto, ownerId: string): MinAdventCalendar {
    const domain = new MinAdventCalendar();
    domain.ownerId = ownerId;
    domain.title = dto.title.trim();
    domain.recipientName = dto.recipientName.trim();
    domain.year = dto.year;
    domain.doors = Array.from({ length: 24 }, (_, index) => {
      const door = new MinAdventDoor();
      door.day = index + 1;
      door.status = MinAdventDoorStatus.Empty;
      return door;
    });
    return domain;
  }
}
