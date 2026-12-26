import type { DefaultEventsMap, Socket } from 'socket.io';

export interface MinRpsSocketData {
  disconnecting?: boolean;
  joiningMatchId?: string;
  matchId?: string;
  playerId?: string;
}

export type MinRpsSocket = Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, MinRpsSocketData>;
