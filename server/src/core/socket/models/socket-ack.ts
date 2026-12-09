export type SocketAck<T = void> =
  | { success: true; data?: T }
  | {
      success: false;
      error: {
        code: string;
        execution: 'not-executed' | 'unknown';
      };
    };
