export const MINADVENT_API_SERVICE_MOCK = {
  createMinAdventCalendar: vi.fn().mockName('createMinAdventCalendar'),
  deleteMinAdventCalendar: vi.fn().mockName('deleteMinAdventCalendar'),
  getMinAdventCalendar: vi.fn().mockName('getMinAdventCalendar'),
  getMinAdventCalendars: vi.fn().mockName('getMinAdventCalendars'),
  getMinAdventSharedCalendar: vi.fn().mockName('getMinAdventSharedCalendar'),
  getMinAdventSharedDoor: vi.fn().mockName('getMinAdventSharedDoor'),
  openMinAdventSharedDoor: vi.fn().mockName('openMinAdventSharedDoor'),
  updateMinAdventSharedDoorReaction: vi.fn().mockName('updateMinAdventSharedDoorReaction'),
  updateMinAdventCalendar: vi.fn().mockName('updateMinAdventCalendar'),
  updateMinAdventCalendarStatus: vi.fn().mockName('updateMinAdventCalendarStatus'),
  updateMinAdventDoor: vi.fn().mockName('updateMinAdventDoor'),
  updateMinAdventDoorStatus: vi.fn().mockName('updateMinAdventDoorStatus'),
};
