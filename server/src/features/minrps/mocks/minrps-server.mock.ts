export const MINRPS_SERVER_TO_EMIT_MOCK = vi.fn();
export const MINRPS_SERVER_TO_EXCEPT_EMIT_MOCK = vi.fn();
export const MINRPS_SERVER_TO_EXCEPT_MOCK = vi.fn().mockReturnValue({ emit: MINRPS_SERVER_TO_EXCEPT_EMIT_MOCK });

export const MINRPS_SERVER_MOCK = {
  to: vi.fn().mockReturnValue({
    emit: MINRPS_SERVER_TO_EMIT_MOCK,
    except: MINRPS_SERVER_TO_EXCEPT_MOCK,
  }),
};
