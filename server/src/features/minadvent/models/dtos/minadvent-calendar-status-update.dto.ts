import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Min } from 'class-validator';
import { MinAdventCalendarStatus } from '../enums/minadvent-calendar-status.enum.js';

export class MinAdventCalendarStatusUpdateDto {
  @ApiProperty({ enum: [MinAdventCalendarStatus.Published, MinAdventCalendarStatus.Archived] })
  @IsIn([MinAdventCalendarStatus.Published, MinAdventCalendarStatus.Archived])
  public status!: MinAdventCalendarStatus.Published | MinAdventCalendarStatus.Archived;

  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  public expectedVersion!: number;
}
