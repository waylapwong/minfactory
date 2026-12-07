import { ApiProperty } from '@nestjs/swagger';
import { MinAdventDoorStatus } from '../enums/minadvent-door-status.enum.js';
import { MinAdventReaction } from '../enums/minadvent-reaction.enum.js';

export class MinAdventSharedDoorOpenResponseDto {
  @ApiProperty({ minimum: 1, maximum: 24 })
  public day!: number;

  @ApiProperty({ enum: MinAdventDoorStatus, enumName: 'MinAdventDoorStatus' })
  public status!: MinAdventDoorStatus;

  @ApiProperty()
  public version!: number;

  @ApiProperty()
  public firstOpened!: boolean;

  @ApiProperty()
  public text!: string;

  @ApiProperty({
    type: 'string',
    nullable: true,
    pattern: '^(❤️|😍|😂|🥹|😭)$',
    description: 'Optional emoji reaction: ❤️, 😍, 😂, 🥹, or 😭.',
  })
  public reaction!: MinAdventReaction | null;
}
