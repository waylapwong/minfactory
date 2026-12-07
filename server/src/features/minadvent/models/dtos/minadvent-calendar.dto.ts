import { ApiProperty } from '@nestjs/swagger';
import { MinAdventDoorDto } from './minadvent-door.dto.js';
import { MinAdventCalendarStatus } from '../enums/minadvent-calendar-status.enum.js';

export class MinAdventCalendarDto {
  @ApiProperty()
  public id!: string;

  @ApiProperty({ maxLength: 50 })
  public title!: string;

  @ApiProperty({ maxLength: 50 })
  public recipientName!: string;

  @ApiProperty({ type: 'string', nullable: true, maxLength: 512 })
  public dedication!: string | null;

  @ApiProperty()
  public year!: number;

  @ApiProperty({ type: 'string', format: 'date-time' })
  public createdAt!: Date;

  @ApiProperty()
  public version!: number;

  @ApiProperty({ enum: MinAdventCalendarStatus, enumName: 'MinAdventCalendarStatus' })
  public status!: MinAdventCalendarStatus;

  @ApiProperty()
  public published!: boolean;

  @ApiProperty({ type: [MinAdventDoorDto] })
  public doors!: MinAdventDoorDto[];
}
