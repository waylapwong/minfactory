import { MinAdventSharedCalendarDto } from '../models/dtos/minadvent-shared-calendar.dto';
import { MinAdventSharedDoorContentDto } from '../models/dtos/minadvent-shared-door-content.dto';
import { MinAdventSharedDoorOpenResponseDto } from '../models/dtos/minadvent-shared-door-open-response.dto';
import { MinAdventSharedDoorOpenDto } from '../models/dtos/minadvent-shared-door-open.dto';
import { MinAdventSharedDoorReactionUpdateDto } from '../models/dtos/minadvent-shared-door-reaction-update.dto';
import { MinAdventSharedDoorReactionUpdateResponseDto } from '../models/dtos/minadvent-shared-door-reaction-update-response.dto';

export class MinAdventSharedCalendarServiceMock {
  public getSharedCalendar = jest.fn<Promise<MinAdventSharedCalendarDto | null>, [string]>().mockResolvedValue(null);
  public getSharedDoor = jest
    .fn<Promise<MinAdventSharedDoorContentDto | null>, [string, number]>()
    .mockResolvedValue(null);
  public openSharedDoor = jest
    .fn<Promise<MinAdventSharedDoorOpenResponseDto | null>, [string, number, MinAdventSharedDoorOpenDto]>()
    .mockResolvedValue(null);
  public updateSharedDoorReaction = jest
    .fn<
      Promise<MinAdventSharedDoorReactionUpdateResponseDto | null>,
      [string, number, MinAdventSharedDoorReactionUpdateDto]
    >()
    .mockResolvedValue(null);
}
