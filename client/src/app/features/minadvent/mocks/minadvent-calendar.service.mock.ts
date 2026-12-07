import { signal } from '@angular/core';
import { MinAdventCalendar } from '../models/minadvent-calendar.model';

export const MINADVENT_CALENDARS_SIGNAL = signal<MinAdventCalendar[]>([]);

export const MINADVENT_CALENDAR_SERVICE_MOCK = {
  calendars: MINADVENT_CALENDARS_SIGNAL.asReadonly(),
  createCalendar: vi.fn().mockName('createCalendar'),
  deleteCalendar: vi.fn().mockName('deleteCalendar'),
  getCalendar: vi.fn().mockName('getCalendar'),
  getSharedCalendar: vi.fn().mockName('getSharedCalendar'),
  getSharedDoor: vi.fn().mockName('getSharedDoor'),
  openSharedDoor: vi.fn().mockName('openSharedDoor'),
  updateSharedDoorReaction: vi.fn().mockName('updateSharedDoorReaction'),
  getSharing: vi.fn().mockName('getSharing'),
  loadCalendars: vi.fn().mockName('loadCalendars'),
  updateCalendar: vi.fn().mockName('updateCalendar'),
  updateStatus: vi.fn().mockName('updateStatus'),
  updateDoor: vi.fn().mockName('updateDoor'),
  closeDoor: vi.fn().mockName('closeDoor'),
  updateSharing: vi.fn().mockName('updateSharing'),
  rotateSharingToken: vi.fn().mockName('rotateSharingToken'),
};
