import { MinAdventSharedCalendarDto } from '../models/dtos/minadvent-shared-calendar.dto';
import { MinAdventSharedDoorContentDto } from '../models/dtos/minadvent-shared-door-content.dto';
import { MinAdventSharedDoorOpenResponseDto } from '../models/dtos/minadvent-shared-door-open-response.dto';
import { MinAdventSharedDoorOpenDto } from '../models/dtos/minadvent-shared-door-open.dto';
import { MinAdventSharedDoorReactionUpdateDto } from '../models/dtos/minadvent-shared-door-reaction-update.dto';
import { MinAdventSharedDoorReactionUpdateResponseDto } from '../models/dtos/minadvent-shared-door-reaction-update-response.dto';

export class MinAdventSharedCalendarServiceMock {
  public getSharedCalendar = vi
    .fn<(token: string) => Promise<MinAdventSharedCalendarDto | null>>()
    .mockResolvedValue(null);
  public getSharedDoor = vi
    .fn<(token: string, doorNumber: number) => Promise<MinAdventSharedDoorContentDto | null>>()
    .mockResolvedValue(null);
  public openSharedDoor = vi
    .fn<
      (
        token: string,
        doorNumber: number,
        payload: MinAdventSharedDoorOpenDto,
      ) => Promise<MinAdventSharedDoorOpenResponseDto | null>
    >()
    .mockResolvedValue(null);
  public updateSharedDoorReaction = vi
    .fn<
      (
        token: string,
        doorNumber: number,
        payload: MinAdventSharedDoorReactionUpdateDto,
      ) => Promise<MinAdventSharedDoorReactionUpdateResponseDto | null>
    >()
    .mockResolvedValue(null);
}
