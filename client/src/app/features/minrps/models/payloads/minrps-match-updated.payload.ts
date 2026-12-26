import { MinRpsMove } from '../../../../core/generated';
import { MinRpsMatchPhase } from '../enums/minrps-match-phase.enum';

export class MinRpsMatchUpdatedPayload {
  public matchId!: string;
  public ownSeat!: 1 | 2 | null;
  public seats!: [
    {
      occupied: boolean;
      confirmed: boolean;
      move?: Exclude<MinRpsMove, 'none'>;
    },
    {
      occupied: boolean;
      confirmed: boolean;
      move?: Exclude<MinRpsMove, 'none'>;
    },
  ];
  public spectatorCount!: number;
  public phase!: MinRpsMatchPhase;
  public encounterId!: string | null;
  public roundNumber!: number | null;
  public result!: 1 | 2 | 'draw' | null;
  public history!: (1 | 2 | 'draw')[];
}
