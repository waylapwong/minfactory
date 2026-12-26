import { MinRpsResult } from '../models/enums/minrps-game-result.enum.js';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchState } from '../models/payloads/minrps-match-state.js';
import { MinRpsMatchStateMapper } from './minrps-match-state.mapper.js';

describe('MinRpsMatchStateMapper', () => {
  it('projects only the recipient gesture before the result phase', () => {
    const state = new MinRpsMatchState({
      matchId: 'match-1',
      encounterId: 'encounter-1',
      phase: MinRpsMatchPhase.Playing,
      roundNumber: 1,
      observers: ['observer-1', 'observer-2'],
      seats: [
        { playerId: 'player-1', occupied: true, confirmed: true, move: MinRpsMove.Rock },
        { playerId: 'player-2', occupied: true, confirmed: false, move: MinRpsMove.None },
      ],
      result: MinRpsResult.None,
      history: [],
    });

    const playerView = MinRpsMatchStateMapper.toUpdatedPayload(state, 'player-1');
    const observerView = MinRpsMatchStateMapper.toUpdatedPayload(state, 'observer-1');

    expect(playerView).toMatchObject({
      matchId: 'match-1',
      ownSeat: 1,
      spectatorCount: 2,
      seats: [
        { occupied: true, confirmed: true, move: MinRpsMove.Rock },
        { occupied: true, confirmed: false },
      ],
    });
    expect(playerView.seats[1]).not.toHaveProperty('move');
    expect(playerView).not.toHaveProperty('observers');
    expect(playerView).not.toHaveProperty('player1Id');
    expect(observerView.ownSeat).toBeNull();
    expect(observerView.seats[0]).not.toHaveProperty('move');
    expect(observerView).not.toHaveProperty('observers');
  });

  it('reveals both gestures and maps results only during the result phase', () => {
    const state = new MinRpsMatchState({
      matchId: 'match-1',
      encounterId: 'encounter-1',
      phase: MinRpsMatchPhase.Result,
      roundNumber: 1,
      observers: [],
      seats: [
        { playerId: 'player-1', occupied: true, confirmed: true, move: MinRpsMove.Rock },
        { playerId: 'player-2', occupied: true, confirmed: true, move: MinRpsMove.Paper },
      ],
      result: MinRpsResult.Player2,
      history: [MinRpsResult.Player1, MinRpsResult.Player2, MinRpsResult.Draw],
    });

    const observerView = MinRpsMatchStateMapper.toUpdatedPayload(state, 'observer-1');

    expect(observerView.ownSeat).toBeNull();
    expect(observerView.seats[0].move).toBe(MinRpsMove.Rock);
    expect(observerView.seats[1].move).toBe(MinRpsMove.Paper);
    expect(observerView.result).toBe(2);
    expect(observerView.history).toEqual([1, 2, 'draw']);
  });
});
