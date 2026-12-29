export const MINPOKER_GUEST_CREDENTIAL_REPOSITORY_MOCK = {
  create: vi.fn(),
  findActive: vi.fn().mockResolvedValue(null),
  revoke: vi.fn(),
};
