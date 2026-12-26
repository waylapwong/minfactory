import { Injectable } from '@nestjs/common';
import { MinRpsPlayResultDto } from '../models/dtos/minrps-play-result.dto.js';
import { MinRpsPlayDto } from '../models/dtos/minrps-play.dto.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';
import { MinRpsResultRule } from '../models/domains/minrps-result-rule.js';

@Injectable()
export class MinRpsSingleplayerService {
  public playGame(playDto: MinRpsPlayDto): MinRpsPlayResultDto {
    const player2Move: MinRpsMove = this.getRandomMove();
    const responseDto: MinRpsPlayResultDto = new MinRpsPlayResultDto();
    responseDto.player1Move = playDto.player1Move;
    responseDto.player2Move = player2Move;
    responseDto.result = MinRpsResultRule.determine(playDto.player1Move, player2Move);
    return responseDto;
  }

  private getRandomMove(): MinRpsMove {
    const moves: MinRpsMove[] = [MinRpsMove.Rock, MinRpsMove.Paper, MinRpsMove.Scissors];
    const randomIndex: number = Math.floor(Math.random() * moves.length);
    return moves[randomIndex];
  }
}
