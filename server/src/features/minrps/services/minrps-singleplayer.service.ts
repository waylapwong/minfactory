import { Injectable } from '@nestjs/common';
import { MinRpsDomainMapper } from '../mapper/minrps-domain.mapper.js';
import { MinRpsDtoMapper } from '../mapper/minrps-dto.mapper.js';
import { MinRpsGame } from '../models/domains/minrps-game.js';
import { MinRpsPlayer } from '../models/domains/minrps-player.js';
import { MinRpsPlayResultDto } from '../models/dtos/minrps-play-result.dto.js';
import { MinRpsPlayDto } from '../models/dtos/minrps-play.dto.js';
import { MinRpsResult } from '../models/enums/minrps-game-result.enum.js';
import { MinRpsMove } from '../models/enums/minrps-move.enum.js';

@Injectable()
export class MinRpsSingleplayerService {
  public playGame(playDto: MinRpsPlayDto): MinRpsPlayResultDto {
    // Mapping
    const domain: MinRpsGame = MinRpsDtoMapper.playDtoToDomain(playDto);
    // NPC setup
    const npcPlayer: MinRpsPlayer = new MinRpsPlayer();
    npcPlayer.id = 'npc'; // Set NPC ID
    npcPlayer.name = 'NPC';
    domain.setPlayer2(npcPlayer);
    domain.setPlayer2Move(this.getRandomMove());
    // Game result
    const result: MinRpsResult = domain.getResult();
    // Mapping
    const responseDto: MinRpsPlayResultDto = MinRpsDomainMapper.toPlayResultDto(domain);
    responseDto.result = result;

    return responseDto;
  }

  private getRandomMove(): MinRpsMove {
    const moves: MinRpsMove[] = [MinRpsMove.Rock, MinRpsMove.Paper, MinRpsMove.Scissors];
    const randomIndex: number = Math.floor(Math.random() * moves.length);
    return moves[randomIndex];
  }
}
