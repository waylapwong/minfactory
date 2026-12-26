import { Subject } from 'rxjs';
import { MinRpsMatchUpdate } from '../models/payloads/minrps-match-update.js';

export const MINRPS_MATCH_UPDATES_SUBJECT: Subject<MinRpsMatchUpdate> = new Subject<MinRpsMatchUpdate>();

export const MINRPS_MULTIPLAYER_SERVICE_MOCK = {
  matchUpdates$: MINRPS_MATCH_UPDATES_SUBJECT.asObservable(),
  handleConnection: vi.fn(),
  handleDisconnect: vi.fn(),
  joinMatch: vi.fn(),
  seatPlayer: vi.fn(),
  playMatch: vi.fn(),
  releasePlayer: vi.fn(),
  syncMatch: vi.fn(),
  projectMatchUpdatedPayload: vi.fn((state) => state),
};
