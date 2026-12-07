import { MinAdventCalendarEntity } from '../models/entities/minadvent-calendar.entity.js';
import { MinAdventCalendarStatus } from '../models/enums/minadvent-calendar-status.enum.js';
import { MinAdventSharedDoorReactionUpdateDto } from '../models/dtos/minadvent-shared-door-reaction-update.dto.js';

export class MinAdventCalendarRepositoryMock {
  public create = vi
    .fn<(calendar: Partial<MinAdventCalendarEntity>) => Promise<MinAdventCalendarEntity>>()
    .mockResolvedValue(new MinAdventCalendarEntity());
  public findById = vi.fn<(id: string) => Promise<MinAdventCalendarEntity | null>>().mockResolvedValue(null);
  public findByActiveToken = vi
    .fn<(token: string) => Promise<MinAdventCalendarEntity | null>>()
    .mockResolvedValue(null);
  public getSharedDoor = vi
    .fn<(token: string, doorNumber: number) => Promise<MinAdventCalendarEntity | null>>()
    .mockResolvedValue(null);
  public openSharedDoor = vi
    .fn<
      (
        token: string,
        doorNumber: number,
        visitorNumber: number,
        date: { year: number; month: number; day: number },
      ) => Promise<{ calendar: MinAdventCalendarEntity; firstOpened: boolean }>
    >()
    .mockResolvedValue({ calendar: new MinAdventCalendarEntity(), firstOpened: true });
  public updateSharedDoorReaction = vi
    .fn<
      (
        token: string,
        doorNumber: number,
        visitorNumber: number,
        reaction: MinAdventSharedDoorReactionUpdateDto['reaction'],
      ) => Promise<MinAdventCalendarEntity>
    >()
    .mockResolvedValue(new MinAdventCalendarEntity());
  public findByOwner = vi.fn<(ownerId: string) => Promise<MinAdventCalendarEntity[]>>().mockResolvedValue([]);
  public update = vi
    .fn<(calendar: MinAdventCalendarEntity, ownerId: number) => Promise<MinAdventCalendarEntity>>()
    .mockResolvedValue(new MinAdventCalendarEntity());
  public closeDoor = vi
    .fn<(...args: [string, string, number, number]) => Promise<MinAdventCalendarEntity>>()
    .mockResolvedValue(new MinAdventCalendarEntity());
  public replaceDoorText = vi
    .fn<(...args: [string, string, number, number, string]) => Promise<MinAdventCalendarEntity>>()
    .mockResolvedValue(new MinAdventCalendarEntity());
  public updateSharing = vi
    .fn<(...args: [string, string, number, boolean, string | null]) => Promise<MinAdventCalendarEntity>>()
    .mockResolvedValue(new MinAdventCalendarEntity());
  public updateStatus = vi
    .fn<
      (
        ownerId: string,
        calendarId: string,
        userId: number,
        status: MinAdventCalendarStatus.Published | MinAdventCalendarStatus.Archived,
      ) => Promise<MinAdventCalendarEntity>
    >()
    .mockResolvedValue(new MinAdventCalendarEntity());
}
