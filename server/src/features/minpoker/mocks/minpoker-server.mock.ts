export const MINPOKER_SERVER_TO_EMIT_MOCK = vi.fn();

export const MINPOKER_SERVER_MOCK = {
  emit: vi.fn(),
  to: vi.fn().mockReturnValue({
    emit: MINPOKER_SERVER_TO_EMIT_MOCK,
  }),
};
