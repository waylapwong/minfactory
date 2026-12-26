import { MinRpsMove, MinRpsResult } from '../../../core/generated';
import { MinRpsGame } from '../models/domains/minrps-game';
import { MinRpsPlayer } from '../models/domains/minrps-player';
import { MinRpsMatchUpdatedPayload } from '../models/payloads/minrps-match-updated.payload';

export class MinRpsPayloadMapper {
  public static matchUpdatedPayloadToDomain(payload: MinRpsMatchUpdatedPayload): MinRpsGame {
    const domain: MinRpsGame = new MinRpsGame();

    domain.id = payload.matchId;
    domain.spectatorCount = payload.spectatorCount;
    domain.encounterId = payload.encounterId ?? '';
    domain.phase = payload.phase;
    domain.roundNumber = payload.roundNumber ?? 0;
    if (payload.ownSeat === null) {
      domain.observers.set('self', new MinRpsPlayer({ id: 'self' }));
    }
    domain.player1 = new MinRpsPlayer({
      hasSelectedMove: payload.seats[0].confirmed,
      id: payload.ownSeat === 1 ? 'self' : payload.seats[0].occupied ? 'opponent' : '',
      isSeated: payload.seats[0].occupied,
      move: payload.seats[0].move ?? MinRpsMove.None,
      name: 'Spieler 1',
    });
    domain.player2 = new MinRpsPlayer({
      hasSelectedMove: payload.seats[1].confirmed,
      id: payload.ownSeat === 2 ? 'self' : payload.seats[1].occupied ? 'opponent' : '',
      isSeated: payload.seats[1].occupied,
      move: payload.seats[1].move ?? MinRpsMove.None,
      name: 'Spieler 2',
    });
    domain.resultHistory = payload.history.map((result: 1 | 2 | 'draw') => this.toDomainResult(result));
    domain.result = payload.result === null ? MinRpsResult.None : this.toDomainResult(payload.result);

    return domain;
  }

  private static toDomainResult(result: 1 | 2 | 'draw'): MinRpsResult {
    switch (result) {
      case 1:
        return MinRpsResult.Player1;
      case 2:
        return MinRpsResult.Player2;
      case 'draw':
        return MinRpsResult.Draw;
    }
  }
}
