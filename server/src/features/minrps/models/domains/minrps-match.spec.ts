import { MinRpsMatch } from './minrps-match.js';
import { MinRpsMatchPhase } from '../enums/minrps-match-phase.enum.js';
import { MinRpsMove } from '../enums/minrps-move.enum.js';
import { MinRpsResult } from '../enums/minrps-game-result.enum.js';
import { MinRpsResultRule } from './minrps-result-rule.js';

describe('MinRpsMatch', () => {
  describe('round lifecycle', () => {
    it('starts a new encounter when both seats are filled and records one result per round', () => {
      const match = new MinRpsMatch();
      match.addObserver('player-1');
      match.addObserver('player-2');
      match.seatPlayer('player-1', 1);
      expect(match.phase).toBe(MinRpsMatchPhase.Waiting);

      match.seatPlayer('player-2', 2);
      const encounterId: string = match.encounterId;
      expect(encounterId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
      expect(match.phase).toBe(MinRpsMatchPhase.Playing);
      expect(match.roundNumber).toBe(1);

      match.play('player-1', MinRpsMove.Rock, encounterId, 1);
      expect(match.phase).toBe(MinRpsMatchPhase.Playing);
      expect(match.resultHistory).toEqual([]);
      expect(() => match.play('player-1', MinRpsMove.Paper, encounterId, 1)).toThrow('MINRPS_MOVE_ALREADY_SUBMITTED');
      expect(match.player1.move).toBe(MinRpsMove.Rock);
      expect(match.player2.move).toBe(MinRpsMove.None);

      match.play('player-2', MinRpsMove.Scissors, encounterId, 1);
      expect(match.phase).toBe(MinRpsMatchPhase.Result);
      expect(match.result).toBe(MinRpsResult.Player1);
      expect(match.resultHistory).toEqual([MinRpsResult.Player1]);
      expect(() => match.play('player-1', MinRpsMove.Paper, encounterId, 1)).toThrow('MINRPS_STALE_ROUND');

      expect(match.advanceRound(encounterId, 1)).toBe(true);
      expect(match.roundNumber).toBe(2);
      expect(match.phase).toBe(MinRpsMatchPhase.Playing);
      expect(match.player1.move).toBe(MinRpsMove.None);
      expect(match.player2.move).toBe(MinRpsMove.None);
      expect(match.resultHistory).toEqual([MinRpsResult.Player1]);
      expect(match.advanceRound(encounterId, 1)).toBe(false);
    });

    it('ends an encounter and clears its history when a player releases their seat', () => {
      const match = new MinRpsMatch();
      match.addObserver('player-1');
      match.addObserver('player-2');
      match.seatPlayer('player-1', 1);
      match.seatPlayer('player-2', 2);
      const previousEncounterId: string = match.encounterId;

      match.releasePlayer('player-1');
      expect(match.phase).toBe(MinRpsMatchPhase.Waiting);
      expect(match.encounterId).toBe('');
      expect(match.roundNumber).toBe(0);
      expect(match.player1.id).toBe('');
      expect(match.observers.has('player-1')).toBe(true);
      expect(match.resultHistory).toEqual([]);

      match.seatPlayer('player-1', 1);
      expect(match.phase).toBe(MinRpsMatchPhase.Playing);
      expect(match.encounterId).not.toBe(previousEncounterId);
      expect(match.roundNumber).toBe(1);
    });

    it.each(['waiting', 'playing', 'result'] as const)(
      'clears round state when a player releases their seat during %s',
      (phase) => {
        const match = new MinRpsMatch();
        match.addObserver('player-1');
        match.addObserver('player-2');
        match.seatPlayer('player-1', 1);
        if (phase !== 'waiting') {
          match.seatPlayer('player-2', 2);
          match.play('player-1', MinRpsMove.Rock, match.encounterId, match.roundNumber);
        }
        if (phase === 'result') {
          match.play('player-2', MinRpsMove.Paper, match.encounterId, match.roundNumber);
        }

        match.releasePlayer('player-1');

        expect(match.phase).toBe(MinRpsMatchPhase.Waiting);
        expect(match.encounterId).toBe('');
        expect(match.roundNumber).toBe(0);
        expect(match.result).toBe(MinRpsResult.None);
        expect(match.resultHistory).toEqual([]);
        expect(match.player1.id).toBe('');
        expect(match.player1.move).toBe(MinRpsMove.None);
        expect(match.player2.move).toBe(MinRpsMove.None);
        expect(match.observers.has('player-1')).toBe(true);
      },
    );
  });

  describe('MinRpsResultRule.determine()', () => {
    it.each([
      [MinRpsMove.Rock, MinRpsMove.Rock, MinRpsResult.Draw],
      [MinRpsMove.Rock, MinRpsMove.Paper, MinRpsResult.Player2],
      [MinRpsMove.Rock, MinRpsMove.Scissors, MinRpsResult.Player1],
      [MinRpsMove.Paper, MinRpsMove.Rock, MinRpsResult.Player1],
      [MinRpsMove.Paper, MinRpsMove.Paper, MinRpsResult.Draw],
      [MinRpsMove.Paper, MinRpsMove.Scissors, MinRpsResult.Player2],
      [MinRpsMove.Scissors, MinRpsMove.Rock, MinRpsResult.Player2],
      [MinRpsMove.Scissors, MinRpsMove.Paper, MinRpsResult.Player1],
      [MinRpsMove.Scissors, MinRpsMove.Scissors, MinRpsResult.Draw],
    ])('determines %s versus %s', (player1Move, player2Move, expected) => {
      expect(MinRpsResultRule.determine(player1Move, player2Move)).toBe(expected);
    });
  });
});
