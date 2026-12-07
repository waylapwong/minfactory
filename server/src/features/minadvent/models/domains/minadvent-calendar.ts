import { MinAdventDoor } from './minadvent-door.js';
import { MinAdventCalendarStatus } from '../enums/minadvent-calendar-status.enum.js';

export class MinAdventCalendar {
  public activeToken: string | null = null;
  public createdAt: Date = new Date();
  public dedication: string | null = null;
  public doors: MinAdventDoor[] = [];
  public id: string = '';
  public ownerId: string = '';
  public recipientName: string = '';
  public status: MinAdventCalendarStatus = MinAdventCalendarStatus.Draft;
  public title: string = '';
  public updatedAt: Date = new Date();
  public version: number = 1;
  public year: number = new Date().getFullYear();
}
