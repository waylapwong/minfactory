import { Test, TestingModule } from '@nestjs/testing';
import { MINRPS_SINGLEPLAYER_SERVICE_MOCK } from '../mocks/minrps-singleplayer.service.mock.js';
import { MinRpsPlayResultDto } from '../models/dtos/minrps-play-result.dto.js';
import { MinRpsPlayDto } from '../models/dtos/minrps-play.dto.js';
import { MinRpsResult } from '../models/enums/minrps-game-result.enum.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsSingleplayerService } from '../services/minrps-singleplayer.service.js';
import { MinRpsSingleplayerController } from './minrps-singleplayer.controller.js';

describe('MinRpsSingleplayerController', () => {
  let controller: MinRpsSingleplayerController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MinRpsSingleplayerController],
      providers: [
        {
          provide: MinRpsSingleplayerService,
          useValue: MINRPS_SINGLEPLAYER_SERVICE_MOCK,
        },
      ],
    }).compile();

    controller = module.get<MinRpsSingleplayerController>(MinRpsSingleplayerController);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('play()', () => {
    it('should play a game and return result', () => {
      const playDto = new MinRpsPlayDto();
      playDto.player1Move = MinRpsMove.Rock;

      const resultDto = new MinRpsPlayResultDto();
      resultDto.player1Move = MinRpsMove.Rock;
      resultDto.player2Move = MinRpsMove.Scissors;
      resultDto.result = MinRpsResult.Player1;

      MINRPS_SINGLEPLAYER_SERVICE_MOCK.playGame.mockReturnValue(resultDto);

      const result = controller.play(playDto, 'test-request-id');

      expect(result).toBe(resultDto);
      expect(MINRPS_SINGLEPLAYER_SERVICE_MOCK.playGame).toHaveBeenCalledWith(playDto);
    });
  });
});
