export const MINADVENT_CALENDAR_REPOSITORY_MOCK = {
  create: vi.fn().mockName('create'),
  delete: vi.fn().mockName('delete'),
  get: vi.fn().mockName('get'),
  getAll: vi.fn().mockName('getAll'),
  getSharedCalendar: vi.fn().mockName('getSharedCalendar'),
  updateSharedDoorReaction: vi.fn().mockName('updateSharedDoorReaction'),
  update: vi.fn().mockName('update'),
  updateStatus: vi.fn().mockName('updateStatus'),
  updateDoor: vi.fn().mockName('updateDoor'),
  updateDoorStatus: vi.fn().mockName('updateDoorStatus'),
};
