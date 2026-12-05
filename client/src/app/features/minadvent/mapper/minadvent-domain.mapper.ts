import { MinAdventCalendarDto } from '../../../core/generated';
import { MinAdventCalendar } from '../models/minadvent-calendar.model';

export class MinAdventDomainMapper {
  public static toCalendar(dto: MinAdventCalendarDto): MinAdventCalendar {
    return {
      createdAt: dto.createdAt,
      id: dto.id,
      title: dto.title,
      recipientName: dto.recipientName,
      dedication: dto.dedication,
      year: dto.year,
      version: dto.version,
      published: dto.published,
      status: dto.status,
      doors: dto.doors.map((door) => ({
        day: door.day,
        status: door.status,
        text: door.text,
        openedAt: door.openedAt,
        reaction: door.reaction,
      })),
    };
  }
}
