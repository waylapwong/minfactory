import { MinRpsResult } from '../models/enums/minrps-game-result.enum.js';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchState } from '../models/payloads/minrps-match-state.js';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload.js';

export class MinRpsMatchStateMapper {
  public static toUpdatedPayload(
    state: MinRpsMatchState,
    participantId: string | undefined,
  ): MinRpsMatchUpdatedPayload {
    const ownSeat: 1 | 2 | null =
      state.seats[0].playerId === participantId ? 1 : state.seats[1].playerId === participantId ? 2 : null;
    const isResult: boolean = state.phase === MinRpsMatchPhase.Result;

    return {
      matchId: state.matchId,
      ownSeat,
      seats: [
        this.toSeatPayload(state.seats[0], ownSeat === 1 || isResult),
        this.toSeatPayload(state.seats[1], ownSeat === 2 || isResult),
      ],
      spectatorCount: state.observers.length,
      phase: state.phase,
      encounterId: state.phase === MinRpsMatchPhase.Waiting ? null : state.encounterId,
      roundNumber: state.phase === MinRpsMatchPhase.Waiting ? null : state.roundNumber,
      result: isResult ? this.toSnapshotResult(state.result) : null,
      history: state.history.map((result: MinRpsResult) => this.toSnapshotResult(result)!),
    };
  }

  private static toSeatPayload(
    seat: MinRpsMatchState['seats'][number],
    revealMove: boolean,
  ): MinRpsMatchUpdatedPayload['seats'][number] {
    const projected: MinRpsMatchUpdatedPayload['seats'][number] = {
      occupied: seat.occupied,
      confirmed: seat.confirmed,
    };
    if (revealMove && seat.move !== MinRpsMove.None) {
      projected.move = seat.move;
    }
    return projected;
  }

  private static toSnapshotResult(result: MinRpsResult): 1 | 2 | 'draw' | null {
    switch (result) {
      case MinRpsResult.Player1:
        return 1;
      case MinRpsResult.Player2:
        return 2;
      case MinRpsResult.Draw:
        return 'draw';
      case MinRpsResult.None:
        return null;
    }
  }
}
