export const MINADVENT_CALENDAR_REPOSITORY_MOCK = {
  create: jasmine.createSpy('create'),
  delete: jasmine.createSpy('delete'),
  get: jasmine.createSpy('get'),
  getAll: jasmine.createSpy('getAll'),
  getSharedCalendar: jasmine.createSpy('getSharedCalendar'),
  updateSharedDoorReaction: jasmine.createSpy('updateSharedDoorReaction'),
  update: jasmine.createSpy('update'),
  updateStatus: jasmine.createSpy('updateStatus'),
  updateDoor: jasmine.createSpy('updateDoor'),
  updateDoorStatus: jasmine.createSpy('updateDoorStatus'),
};
