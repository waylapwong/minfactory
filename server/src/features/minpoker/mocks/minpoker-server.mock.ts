export const MINPOKER_SERVER_TO_EMIT_MOCK = vi.fn();
export const MINPOKER_SOCKET_COLLECTION = new Map<
  string,
  { emit: typeof vi.fn; disconnect: typeof vi.fn; id: string; rooms: Set<string> }
>();

export const MINPOKER_SERVER_MOCK = {
  emit: vi.fn(),
  of: vi.fn().mockReturnValue({
    sockets: MINPOKER_SOCKET_COLLECTION,
  }),
  to: vi.fn().mockReturnValue({
    emit: MINPOKER_SERVER_TO_EMIT_MOCK,
  }),
};
