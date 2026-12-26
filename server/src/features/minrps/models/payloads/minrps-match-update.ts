import { MinRpsMatchState } from './minrps-match-state.js';

export class MinRpsMatchUpdate {
  public readonly state: MinRpsMatchState;
  public readonly correlationId: string;
  public readonly excludedParticipantId?: string;

  constructor(state: MinRpsMatchState, correlationId: string, excludedParticipantId?: string) {
    this.state = state;
    this.correlationId = correlationId;
    this.excludedParticipantId = excludedParticipantId;
  }
}
