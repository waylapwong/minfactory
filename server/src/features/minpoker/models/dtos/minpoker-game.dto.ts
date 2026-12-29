import { ApiProperty } from '@nestjs/swagger';
import { MinPokerGameStatus } from '../enums/minpoker-game-status.enum.js';
import { MinPokerGameVisibility } from '../enums/minpoker-game-visibility.enum.js';

export class MinPokerGameDto {
  @ApiProperty({ example: 2, minimum: 2, maximum: 2 })
  public bigBlind!: number;
  @ApiProperty({ example: '2026-03-24T18:45:30.000Z' })
  public createdAt!: Date;
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000', format: 'uuid' })
  public creatorId!: string;
  @ApiProperty({ example: '0d82d524-adfe-4403-8872-0c3899c727be', format: 'uuid' })
  public id!: string;
  @ApiProperty({ example: 'Test Name', maxLength: 64, minLength: 1 })
  public name!: string;
  @ApiProperty({ example: 10, minimum: 0 })
  public observerCount!: number;
  @ApiProperty({ example: 3, minimum: 0, maximum: 6 })
  public playerCount!: number;
  @ApiProperty({ example: 1, minimum: 1, maximum: 1 })
  public smallBlind!: number;
  @ApiProperty({ enum: MinPokerGameStatus, enumName: 'MinPokerGameStatus', example: MinPokerGameStatus.Waiting })
  public status!: MinPokerGameStatus;
  @ApiProperty({ example: 6, minimum: 6, maximum: 6 })
  public tableSize!: number;
  @ApiProperty({
    enum: MinPokerGameVisibility,
    enumName: 'MinPokerGameVisibility',
    example: MinPokerGameVisibility.Public,
  })
  public visibility!: MinPokerGameVisibility;
}
