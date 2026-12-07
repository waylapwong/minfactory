export const LOGGER_SERVICE_MOCK = {
  debug: vi.fn().mockName('debug'),
  log: vi.fn().mockName('log'),
  warn: vi.fn().mockName('warn'),
  error: vi.fn().mockName('error'),
};
