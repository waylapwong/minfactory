import { MinRpsMatchPhase } from '../enums/minrps-match-phase.enum.js';
import { MinRpsMove } from '../enums/minrps-move.enum.js';

export class MinRpsMatchUpdatedPayload {
  public matchId!: string;
  public ownSeat!: 1 | 2 | null;
  public seats!: [
    {
      occupied: boolean;
      confirmed: boolean;
      move?: MinRpsMove.Rock | MinRpsMove.Paper | MinRpsMove.Scissors;
    },
    {
      occupied: boolean;
      confirmed: boolean;
      move?: MinRpsMove.Rock | MinRpsMove.Paper | MinRpsMove.Scissors;
    },
  ];
  public spectatorCount!: number;
  public phase!: MinRpsMatchPhase;
  public encounterId!: string | null;
  public roundNumber!: number | null;
  public result!: 1 | 2 | 'draw' | null;
  public history!: (1 | 2 | 'draw')[];
}
