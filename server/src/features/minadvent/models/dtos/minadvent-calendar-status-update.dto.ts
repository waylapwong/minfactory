import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Min } from 'class-validator';
import { MinAdventCalendarStatus } from '../enums/minadvent-calendar-status.enum';

export class MinAdventCalendarStatusUpdateDto {
  @ApiProperty({ enum: [MinAdventCalendarStatus.Published, MinAdventCalendarStatus.Closed] })
  @IsIn([MinAdventCalendarStatus.Published, MinAdventCalendarStatus.Closed])
  public status!: MinAdventCalendarStatus.Published | MinAdventCalendarStatus.Closed;

  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  public expectedVersion!: number;
}
