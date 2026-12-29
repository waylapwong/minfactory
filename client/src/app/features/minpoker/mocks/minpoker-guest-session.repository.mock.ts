export const MINPOKER_GUEST_SESSION_REPOSITORY_MOCK = {
  ensureSession: vi.fn().mockName('ensureSession').mockResolvedValue(undefined),
};
