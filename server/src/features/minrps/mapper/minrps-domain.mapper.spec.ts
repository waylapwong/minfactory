import { MinRpsGame } from '../models/domains/minrps-game.js';
import { MinRpsMatch } from '../models/domains/minrps-match.js';
import { MinRpsPlayer } from '../models/domains/minrps-player.js';
import { MinRpsGameDto } from '../models/dtos/minrps-game.dto.js';
import { MinRpsPlayResultDto } from '../models/dtos/minrps-play-result.dto.js';
import { MinRpsGameEntity } from '../models/entities/minrps-game.entity.js';
import { MinRpsResult } from '../models/enums/minrps-game-result.enum.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsMatchPhase } from '../models/enums/minrps-match-phase.enum.js';
import { MinRpsDomainMapper } from './minrps-domain.mapper.js';

describe('MinRpsDomainMapper', () => {
  describe('toDto()', () => {
    it('should map domain to DTO', () => {
      const domain = new MinRpsGame();
      domain.id = 'test-id';
      domain.name = 'Test Game';
      domain.createdAt = new Date('2024-01-01');

      const player1 = new MinRpsPlayer();
      player1.id = 'player-1';
      domain.setPlayer1(player1);

      const player2 = new MinRpsPlayer();
      player2.id = 'player-2';
      domain.setPlayer2(player2);

      const dto: MinRpsGameDto = MinRpsDomainMapper.toDto(domain);

      expect(dto.id).toBe('test-id');
      expect(dto.name).toBe('Test Game');
      expect(dto.createdAt).toEqual(new Date('2024-01-01'));
      expect(dto.playerCount).toBe(2);
      expect(dto.observerCount).toBe(0);
    });

    it('should count observers correctly', () => {
      const domain = new MinRpsGame();
      domain.addObserver('observer-1');
      domain.addObserver('observer-2');

      const dto: MinRpsGameDto = MinRpsDomainMapper.toDto(domain);

      expect(dto.observerCount).toBe(2);
    });
  });

  describe('toEntity()', () => {
    it('should map domain to entity', () => {
      const domain = new MinRpsGame();
      domain.id = 'test-id';
      domain.name = 'Test Game';
      domain.createdAt = new Date('2024-01-01');

      const entity: MinRpsGameEntity = MinRpsDomainMapper.toEntity(domain);

      expect(entity.id).toBe('test-id');
      expect(entity.name).toBe('Test Game');
      expect(entity.createdAt).toEqual(new Date('2024-01-01'));
    });
  });

  describe('toPlayResultDto()', () => {
    it('should map domain to play result DTO', () => {
      const domain = new MinRpsGame();
      const player1 = new MinRpsPlayer();
      player1.move = MinRpsMove.Rock;
      domain.setPlayer1(player1);

      const player2 = new MinRpsPlayer();
      player2.move = MinRpsMove.Scissors;
      domain.setPlayer2(player2);

      const dto: MinRpsPlayResultDto = MinRpsDomainMapper.toPlayResultDto(domain);

      expect(dto.player1Move).toBe(MinRpsMove.Rock);
      expect(dto.player2Move).toBe(MinRpsMove.Scissors);
      expect(dto.result).toBe(MinRpsResult.None);
    });
  });

  describe('toMatchState()', () => {
    it('captures a detached match state for recipient projection', () => {
      const domain = new MinRpsMatch();
      domain.id = 'match-1';
      domain.encounterId = '11111111-1111-4111-8111-111111111111';
      domain.phase = MinRpsMatchPhase.Result;
      domain.roundNumber = 1;
      domain.result = MinRpsResult.Player2;

      const player1 = new MinRpsPlayer();
      player1.id = 'player-1';
      player1.name = 'Alice';
      player1.move = MinRpsMove.Rock;
      domain.setPlayer1(player1);

      const player2 = new MinRpsPlayer();
      player2.id = 'player-2';
      player2.name = 'Bob';
      player2.move = MinRpsMove.Paper;
      domain.setPlayer2(player2);
      domain.resultHistory = [MinRpsResult.Player2];

      const state = MinRpsDomainMapper.toMatchState(domain);

      expect(state.matchId).toBe('match-1');
      expect(state.encounterId).toBe(domain.encounterId);
      expect(state.phase).toBe(MinRpsMatchPhase.Result);
      expect(state.roundNumber).toBe(1);
      expect(state.seats).toEqual([
        { playerId: 'player-1', occupied: true, confirmed: true, move: MinRpsMove.Rock },
        { playerId: 'player-2', occupied: true, confirmed: true, move: MinRpsMove.Paper },
      ]);
      expect(state.history).toEqual([MinRpsResult.Player2]);
      expect(state.result).toBe(MinRpsResult.Player2);
      expect(Object.isFrozen(state)).toBe(true);
      expect(Object.isFrozen(state.seats)).toBe(true);
      expect(Object.isFrozen(state.history)).toBe(true);
    });

    it('captures a state without active round data before both seats are occupied', () => {
      const domain = new MinRpsMatch();
      domain.id = 'match-1';

      const state = MinRpsDomainMapper.toMatchState(domain);

      expect(state.seats[0].occupied).toBe(false);
      expect(state.seats[1].occupied).toBe(false);
      expect(state.history).toEqual([]);
      expect(state.result).toBe(MinRpsResult.None);
    });

    it('copies result history so subsequent mutations cannot change a captured state', () => {
      const domain = new MinRpsMatch();
      domain.resultHistory = [MinRpsResult.Player1, MinRpsResult.Draw, MinRpsResult.Player2];

      const state = MinRpsDomainMapper.toMatchState(domain);
      domain.resultHistory.push(MinRpsResult.Player1);

      expect(state.history).toEqual([MinRpsResult.Player1, MinRpsResult.Draw, MinRpsResult.Player2]);
    });
  });
});
