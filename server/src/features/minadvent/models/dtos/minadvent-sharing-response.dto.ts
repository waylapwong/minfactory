import { ApiProperty } from '@nestjs/swagger';
import { MinAdventCalendarStatus } from '../enums/minadvent-calendar-status.enum.js';

export class MinAdventSharingResponseDto {
  @ApiProperty()
  public published!: boolean;

  @ApiProperty({ enum: MinAdventCalendarStatus, enumName: 'MinAdventCalendarStatus' })
  public status!: MinAdventCalendarStatus;

  @ApiProperty({ required: false })
  public sharedUrl?: string;

  @ApiProperty()
  public version!: number;
}
