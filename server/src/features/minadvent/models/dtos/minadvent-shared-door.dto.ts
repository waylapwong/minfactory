import { ApiProperty } from '@nestjs/swagger';
import { MinAdventDoorStatus } from '../enums/minadvent-door-status.enum';
import { MinAdventReaction } from '../enums/minadvent-reaction.enum';

export class MinAdventSharedDoorDto {
  @ApiProperty()
  public day!: number;

  @ApiProperty({ enum: MinAdventDoorStatus, enumName: 'MinAdventDoorStatus' })
  public status!: MinAdventDoorStatus;

  @ApiProperty({
    type: 'string',
    nullable: true,
    pattern: '^(❤️|😍|😂|🥹|😭)$',
    description: 'Optional emoji reaction: ❤️, 😍, 😂, 🥹, or 😭.',
  })
  public reaction!: MinAdventReaction | null;
}
