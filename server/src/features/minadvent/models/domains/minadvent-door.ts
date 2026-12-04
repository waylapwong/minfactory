import { MinAdventDoorStatus } from '../enums/minadvent-door-status.enum';
import { MinAdventReaction } from '../enums/minadvent-reaction.enum';

export class MinAdventDoor {
  public day: number = 1;
  public openedAt: Date | null = null;
  public reaction: MinAdventReaction | null = null;
  public status: MinAdventDoorStatus = MinAdventDoorStatus.Empty;
  public text: string = '';
}
