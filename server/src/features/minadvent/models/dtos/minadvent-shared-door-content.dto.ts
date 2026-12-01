import { ApiProperty } from '@nestjs/swagger';
import { MinAdventDoorStatus } from '../enums/minadvent-door-status.enum';

export class MinAdventSharedDoorContentDto {
  @ApiProperty({ minimum: 1, maximum: 24 })
  public day!: number;

  @ApiProperty({ enum: MinAdventDoorStatus, enumName: 'MinAdventDoorStatus' })
  public status!: MinAdventDoorStatus;

  @ApiProperty({ maxLength: 512 })
  public text!: string;
}
