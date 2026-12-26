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

  describe('toMatchUpdatedPayload()', () => {
    it('should map domain to match updated payload', () => {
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

      const payload = MinRpsDomainMapper.toMatchUpdatedPayload(domain);

      expect(payload.matchId).toBe('match-1');
      expect(payload.encounterId).toBe(domain.encounterId);
      expect(payload.phase).toBe(MinRpsMatchPhase.Result);
      expect(payload.roundNumber).toBe(1);
      expect(payload.player1Id).toBe('player-1');
      expect(payload.player1IsSeated).toBe(true);
      expect(payload.player1Name).toBe('Spieler 1');
      expect(payload.player1Move).toBe(MinRpsMove.Rock);
      expect(payload.player2Id).toBe('player-2');
      expect(payload.player2IsSeated).toBe(true);
      expect(payload.player2Name).toBe('Spieler 2');
      expect(payload.player2Move).toBe(MinRpsMove.Paper);
      expect(payload.resultHistory).toEqual([MinRpsResult.Player2]);
      expect(payload.result).toBe(MinRpsResult.Player2);
    });

    it('should set result to None when game is not ready', () => {
      const domain = new MinRpsMatch();
      domain.id = 'match-1';

      const payload = MinRpsDomainMapper.toMatchUpdatedPayload(domain);

      expect(payload.player1IsSeated).toBe(false);
      expect(payload.player2IsSeated).toBe(false);
      expect(payload.resultHistory).toEqual([]);
      expect(payload.result).toBe(MinRpsResult.None);
    });

    it('should map result history to payload', () => {
      const domain = new MinRpsMatch();
      domain.resultHistory = [MinRpsResult.Player1, MinRpsResult.Draw, MinRpsResult.Player2];

      const payload = MinRpsDomainMapper.toMatchUpdatedPayload(domain);

      expect(payload.resultHistory).toEqual([MinRpsResult.Player1, MinRpsResult.Draw, MinRpsResult.Player2]);
    });
  });
});
