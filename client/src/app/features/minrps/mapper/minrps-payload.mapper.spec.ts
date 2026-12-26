import { MinRpsMove, MinRpsResult } from '../../../core/generated';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload';
import { MinRpsPayloadMapper } from './minrps-payload.mapper';

describe('MinRpsPayloadMapper', () => {
  describe('matchUpdatedPayloadToDomain()', () => {
    it('maps a recipient snapshot without participant identifiers', () => {
      const payload: MinRpsMatchUpdatedPayload = {
        matchId: '00000000-0000-4000-8000-000000000001',
        ownSeat: 2,
        seats: [
          { occupied: true, confirmed: true },
          { occupied: true, confirmed: true, move: 'paper' },
        ],
        spectatorCount: 2,
        phase: MinRpsMatchPhase.Result,
        encounterId: '11111111-1111-4111-8111-111111111111',
        roundNumber: 1,
        result: 1,
        history: [1, 'draw'],
      };

      const domain = MinRpsPayloadMapper.matchUpdatedPayloadToDomain(payload);

      expect(domain.id).toBe(payload.matchId);
      expect(domain.observerCount).toBe(2);
      expect(domain.player1.id).toBe('opponent');
      expect(domain.player1.name).toBe('Spieler 1');
      expect(domain.player1.isSeated).toBe(true);
      expect(domain.player1.move).toBe(MinRpsMove.None);
      expect(domain.player1.hasSelectedMove).toBe(true);
      expect(domain.player2.id).toBe('self');
      expect(domain.player2.name).toBe('Spieler 2');
      expect(domain.player2.isSeated).toBe(true);
      expect(domain.player2.move).toBe(MinRpsMove.Paper);
      expect(domain.player2.hasSelectedMove).toBe(true);
      expect(domain.result).toBe(MinRpsResult.Player1);
      expect(domain.resultHistory).toEqual([MinRpsResult.Player1, MinRpsResult.Draw]);
    });

    it('copies result history into the domain state', () => {
      const payload: MinRpsMatchUpdatedPayload = {
        matchId: '00000000-0000-4000-8000-000000000001',
        ownSeat: 1,
        seats: [
          { occupied: true, confirmed: true, move: 'paper' },
          { occupied: true, confirmed: true, move: 'scissors' },
        ],
        spectatorCount: 0,
        phase: MinRpsMatchPhase.Result,
        encounterId: '11111111-1111-4111-8111-111111111111',
        roundNumber: 2,
        result: 2,
        history: ['draw'],
      };

      const domain = MinRpsPayloadMapper.matchUpdatedPayloadToDomain(payload);

      expect(domain.resultHistory).not.toBe(payload.history);
      payload.history.push(1);
      expect(domain.resultHistory).toEqual([MinRpsResult.Draw]);
    });

    it('maps a spectator waiting snapshot without exposing participant ids', () => {
      const payload: MinRpsMatchUpdatedPayload = {
        matchId: '00000000-0000-4000-8000-000000000001',
        ownSeat: null,
        seats: [
          { occupied: true, confirmed: false },
          { occupied: false, confirmed: false },
        ],
        spectatorCount: 1,
        phase: MinRpsMatchPhase.Waiting,
        encounterId: null,
        roundNumber: null,
        result: null,
        history: [],
      };

      const domain = MinRpsPayloadMapper.matchUpdatedPayloadToDomain(payload);

      expect(domain.observers.has('self')).toBe(true);
      expect(domain.observerCount).toBe(1);
      expect(domain.player1.id).toBe('opponent');
      expect(domain.player2.id).toBe('');
      expect(domain.resultHistory).toEqual([]);
      expect(domain.result).toBe(MinRpsResult.None);
    });
  });
});
