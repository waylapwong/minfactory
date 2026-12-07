import { ApiProperty } from '@nestjs/swagger';
import { MinAdventReaction } from '../enums/minadvent-reaction.enum.js';

export class MinAdventSharedDoorReactionUpdateResponseDto {
  @ApiProperty({ minimum: 1, maximum: 24 })
  public day!: number;

  @ApiProperty({
    type: 'string',
    nullable: true,
    pattern: '^(❤️|😍|😂|🥹|😭)$',
    description: 'Optional emoji reaction: ❤️, 😍, 😂, 🥹, or 😭.',
  })
  public reaction!: MinAdventReaction | null;

  @ApiProperty()
  public version!: number;
}
