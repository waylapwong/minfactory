import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Min } from 'class-validator';
import { MinAdventReaction } from '../enums/minadvent-reaction.enum.js';

export class MinAdventSharedDoorReactionUpdateDto {
  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  public expectedVersion!: number;

  @ApiProperty({
    type: 'string',
    nullable: true,
    pattern: '^(❤️|😍|😂|🥹|😭)$',
    description: 'One of ❤️, 😍, 😂, 🥹, 😭, or null to remove the reaction.',
  })
  @IsIn([...Object.values(MinAdventReaction), null])
  public reaction!: MinAdventReaction | null;
}
