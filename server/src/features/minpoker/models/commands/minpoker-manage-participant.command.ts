import { IsEnum, IsNotEmpty, IsString, IsUUID } from 'class-validator';
import { MinPokerParticipantAction } from '../enums/minpoker-participant-action.enum.js';

export class MinPokerManageParticipantCommand {
  @IsEnum(MinPokerParticipantAction)
  public action!: MinPokerParticipantAction;

  @IsUUID()
  public correlationId!: string;

  @IsString()
  @IsNotEmpty()
  public matchId!: string;

  @IsUUID()
  public participantId!: string;
}
