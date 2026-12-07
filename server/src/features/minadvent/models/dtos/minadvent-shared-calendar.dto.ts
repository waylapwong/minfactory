import { ApiProperty } from '@nestjs/swagger';
import { MinAdventSharedDoorDto } from './minadvent-shared-door.dto.js';
import { MinAdventCalendarStatus } from '../enums/minadvent-calendar-status.enum.js';

export class MinAdventSharedCalendarDto {
  @ApiProperty()
  public title!: string;

  @ApiProperty()
  public recipientName!: string;

  @ApiProperty({ type: 'string', nullable: true, maxLength: 512 })
  public dedication!: string | null;

  @ApiProperty()
  public year!: number;

  @ApiProperty()
  public version!: number;

  @ApiProperty({ enum: MinAdventCalendarStatus, enumName: 'MinAdventCalendarStatus' })
  public status!: MinAdventCalendarStatus;

  @ApiProperty({ type: MinAdventSharedDoorDto, isArray: true })
  public doors!: MinAdventSharedDoorDto[];
}
