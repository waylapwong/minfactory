import { MinAdventCalendar } from '../models/domains/minadvent-calendar.js';
import { MinAdventDoor } from '../models/domains/minadvent-door.js';
import { MinAdventCalendarDto } from '../models/dtos/minadvent-calendar.dto.js';
import { MinAdventDoorDto } from '../models/dtos/minadvent-door.dto.js';
import { MinAdventCalendarEntity } from '../models/entities/minadvent-calendar.entity.js';
import { MinAdventDoorEntity } from '../models/entities/minadvent-door.entity.js';
import { MinAdventDoorUpdateResponseDto } from '../models/dtos/minadvent-door-update-response.dto.js';
import { MinAdventCalendarStatus } from '../models/enums/minadvent-calendar-status.enum.js';

export class MinAdventDomainMapper {
  public static toDoorEntities(domain: MinAdventCalendar, calendarId: string): MinAdventDoorEntity[] {
    return domain.doors.map((door) => {
      const entity = new MinAdventDoorEntity();
      entity.calendarId = calendarId;
      entity.day = door.day;
      entity.status = door.status;
      entity.text = door.text;
      entity.openedAt = door.openedAt;
      entity.reaction = door.reaction;
      return entity;
    });
  }

  public static toDto(domain: MinAdventCalendar): MinAdventCalendarDto {
    const dto = new MinAdventCalendarDto();
    dto.id = domain.id;
    dto.title = domain.title;
    dto.recipientName = domain.recipientName;
    dto.dedication = domain.dedication;
    dto.year = domain.year;
    dto.createdAt = domain.createdAt;
    dto.version = domain.version;
    dto.status = domain.status;
    dto.published = domain.status !== MinAdventCalendarStatus.Draft;
    dto.doors = domain.doors.map((door) => {
      const doorDto = new MinAdventDoorDto();
      doorDto.day = door.day;
      doorDto.status = door.status;
      doorDto.text = door.text;
      doorDto.openedAt = door.openedAt;
      doorDto.reaction = door.reaction;
      return doorDto;
    });
    return dto;
  }

  public static toDoorUpdateResponse(day: MinAdventDoor, calendar: MinAdventCalendar): MinAdventDoorUpdateResponseDto {
    const dto = new MinAdventDoorUpdateResponseDto();
    dto.day = day.day;
    dto.status = day.status;
    dto.version = calendar.version;
    return dto;
  }

  public static toEntity(domain: MinAdventCalendar): MinAdventCalendarEntity {
    const entity = new MinAdventCalendarEntity();
    if (domain.id) {
      entity.id = domain.id;
    }
    entity.ownerId = domain.ownerId;
    entity.year = domain.year;
    entity.title = domain.title;
    entity.recipientName = domain.recipientName;
    entity.dedication = domain.dedication;
    entity.version = domain.version;
    entity.status = domain.status;
    entity.activeToken = domain.activeToken;
    entity.createdAt = domain.createdAt;
    entity.updatedAt = domain.updatedAt;
    return entity;
  }
}
