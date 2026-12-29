import { MinPokerParticipantAction } from '../enums/minpoker-participant-action.enum';

export class MinPokerMatchManageParticipantCommand {
  public action!: MinPokerParticipantAction;
  public matchId!: string;
  public participantId!: string;
}
