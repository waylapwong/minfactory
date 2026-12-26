import { MinRpsResult } from '../enums/minrps-game-result.enum.js';
import { MinRpsMove } from '../enums/minrps-move.enum.js';

export class MinRpsResultRule {
  public static determine(player1Move: MinRpsMove, player2Move: MinRpsMove): MinRpsResult {
    if (player1Move === player2Move) {
      return MinRpsResult.Draw;
    }

    if (
      (player1Move === MinRpsMove.Rock && player2Move === MinRpsMove.Scissors) ||
      (player1Move === MinRpsMove.Paper && player2Move === MinRpsMove.Rock) ||
      (player1Move === MinRpsMove.Scissors && player2Move === MinRpsMove.Paper)
    ) {
      return MinRpsResult.Player1;
    }

    return MinRpsResult.Player2;
  }
}
