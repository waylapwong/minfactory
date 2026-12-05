export interface MinAdventCalendar {
  doors: MinAdventDoor[];
  createdAt: string;
  id: string;
  dedication: string | null;
  published: boolean;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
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
  openedAt: string | null;
  reaction: string | null;
  status: 'EMPTY' | 'FILLED' | 'OPENED';
  text: string;
}
