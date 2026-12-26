import { MinRpsResult } from '../enums/minrps-game-result.enum.js';
import { MinRpsMatchPhase } from '../enums/minrps-match-phase.enum.js';
import { MinRpsMove } from '../enums/minrps-move.enum.js';

export class MinRpsMatchState {
  public readonly matchId: string;
  public readonly encounterId: string;
  public readonly phase: MinRpsMatchPhase;
  public readonly roundNumber: number;
  public readonly observers: readonly string[];
  public readonly seats: readonly [
    {
      readonly playerId: string;
      readonly occupied: boolean;
      readonly confirmed: boolean;
      readonly move: MinRpsMove;
    },
    {
      readonly playerId: string;
      readonly occupied: boolean;
      readonly confirmed: boolean;
      readonly move: MinRpsMove;
    },
  ];
  public readonly result: MinRpsResult;
  public readonly history: readonly MinRpsResult[];

  constructor(state: {
    matchId: string;
    encounterId: string;
    phase: MinRpsMatchPhase;
    roundNumber: number;
    observers: readonly string[];
    seats: MinRpsMatchState['seats'];
    result: MinRpsResult;
    history: readonly MinRpsResult[];
  }) {
    this.matchId = state.matchId;
    this.encounterId = state.encounterId;
    this.phase = state.phase;
    this.roundNumber = state.roundNumber;
    this.observers = Object.freeze([...state.observers]);
    this.seats = Object.freeze([Object.freeze({ ...state.seats[0] }), Object.freeze({ ...state.seats[1] })]);
    this.result = state.result;
    this.history = Object.freeze([...state.history]);
    Object.freeze(this);
  }
}
