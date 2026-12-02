export interface MinAdventCalendar {
  completed: boolean;
  doors: MinAdventDoor[];
  id: string;
  published: boolean;
  recipientName: string;
  title: string;
  version: number;
  year: number;
}

export interface MinAdventCalendarGroup {
  calendars: MinAdventCalendar[];
  year: number;
}

export interface MinAdventDoor {
  day: number;
  status: 'EMPTY' | 'FILLED' | 'OPENED';
  text: string;
}
