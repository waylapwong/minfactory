export const MinRpsErrorCode = {
  Game: {
    NameConflict: 'MINRPS_NAME_CONFLICT',
    NotFound: 'MINRPS.GAME.NOT_FOUND',
    NotEmpty: 'MINRPS.GAME.NOT_EMPTY',
    SaveFailed: 'MINRPS.GAME.SAVE_FAILED',
  },
  Match: {
    MatchNotFound: 'MINRPS_MATCH_NOT_FOUND',
    NotJoined: 'MINRPS_NOT_JOINED',
    InvalidRole: 'MINRPS_INVALID_ROLE',
    SeatOccupied: 'MINRPS_SEAT_OCCUPIED',
    MoveAlreadySubmitted: 'MINRPS_MOVE_ALREADY_SUBMITTED',
    StaleRound: 'MINRPS_STALE_ROUND',
    InvalidMove: 'MINRPS_INVALID_MOVE',
  },
};
