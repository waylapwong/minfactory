import type { DefaultEventsMap, Socket } from 'socket.io';

export interface MinPokerSocketData {
  accountId?: string;
  guestCredentialId?: string;
  guestPrincipalKey?: string;
  matchId?: string;
  participantId?: string;
  principalKey?: string;
}

export type MinPokerSocket = Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, MinPokerSocketData>;
