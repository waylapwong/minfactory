import { MinAdventDoorStatus } from '../enums/minadvent-door-status.enum';

export class MinAdventDoor {
  public day: number = 1;
  public openedAt: Date | null = null;
  public status: MinAdventDoorStatus = MinAdventDoorStatus.Empty;
  public text: string = '';
}
