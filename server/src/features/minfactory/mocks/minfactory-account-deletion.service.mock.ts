export const MINFACTORY_ACCOUNT_DELETION_SERVICE_MOCK = {
  deleteUserResources: vi.fn().mockResolvedValue(undefined),
  registerCleanup: vi.fn(),
};
