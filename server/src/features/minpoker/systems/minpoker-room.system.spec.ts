import { createMinPokerSocketMock } from '../mocks/minpoker-socket.mock.js';
import { MinPokerEvent } from '../models/enums/minpoker-event.enum.js';
import { MinPokerRoomSystem } from './minpoker-room.system.js';

describe('MinPokerRoomSystem', () => {
  let system: MinPokerRoomSystem;
  let socket: ReturnType<typeof createMinPokerSocketMock>;
  let sockets: Map<string, ReturnType<typeof createMinPokerSocketMock>>;
  let roomEmit: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    system = new MinPokerRoomSystem();
    socket = createMinPokerSocketMock('socket-1');
    sockets = new Map([[socket.id, socket]]);
    roomEmit = vi.fn();
    system.setNamespace({
      sockets,
      to: vi.fn().mockReturnValue({ emit: roomEmit }),
    } as any);
  });

  afterEach(() => vi.clearAllMocks());

  describe('addPlayerToRoom()', () => {
    it('should call socket.join and track the player in the room', () => {
      system.addPlayerToRoom(socket as any, 'room-1');

      expect(socket.join).toHaveBeenCalledWith('room-1');
      expect(system.getPlayerRoomName(socket as any)).toBe('room-1');
    });

    it('should not create a duplicate room entry when room already exists', () => {
      const socket2 = createMinPokerSocketMock('socket-2');

      system.addPlayerToRoom(socket as any, 'room-1');
      system.addPlayerToRoom(socket2 as any, 'room-1');

      expect(system.getPlayerRoomName(socket as any)).toBe('room-1');
      expect(system.getPlayerRoomName(socket2 as any)).toBe('room-1');
    });
  });

  describe('getPlayerRoomName()', () => {
    it('should return the room name when player is in a room', () => {
      system.addPlayerToRoom(socket as any, 'room-1');

      expect(system.getPlayerRoomName(socket as any)).toBe('room-1');
    });

    it('should return null when player is not in any room', () => {
      expect(system.getPlayerRoomName(socket as any)).toBeNull();
    });
  });

  describe('removePlayerFromRoom()', () => {
    it('should remove player from room and call socket.leave', () => {
      system.addPlayerToRoom(socket as any, 'room-1');

      system.removePlayerFromRoom(socket as any, 'room-1');

      expect(socket.leave).toHaveBeenCalledWith('room-1');
      expect(system.getPlayerRoomName(socket as any)).toBeNull();
    });

    it('should delete the room when the last player leaves', () => {
      system.addPlayerToRoom(socket as any, 'room-1');

      system.removePlayerFromRoom(socket as any, 'room-1');

      // Room should be gone; adding same socket again should work cleanly
      system.addPlayerToRoom(socket as any, 'room-1');
      expect(system.getPlayerRoomName(socket as any)).toBe('room-1');
    });

    it('should not throw when room does not exist', () => {
      expect(() => system.removePlayerFromRoom(socket as any, 'non-existent')).not.toThrow();
      expect(socket.leave).toHaveBeenCalledWith('non-existent');
    });
  });

  describe('removePlayerFromAllRooms()', () => {
    it('should remove player from all rooms they are in', () => {
      const socket2 = createMinPokerSocketMock('socket-2');
      sockets.set(socket2.id, socket2);
      system.addPlayerToRoom(socket as any, 'room-1');
      system.addPlayerToRoom(socket as any, 'room-2');
      system.addPlayerToRoom(socket2 as any, 'room-1');

      system.removePlayerFromAllRooms(socket as any);

      expect(system.getPlayerRoomName(socket as any)).toBeNull();
      expect(system.getPlayerRoomName(socket2 as any)).toBe('room-1');
    });

    it('should skip rooms where the player is not present', () => {
      const socket2 = createMinPokerSocketMock('socket-2');
      system.addPlayerToRoom(socket2 as any, 'room-1');
      system.addPlayerToRoom(socket as any, 'room-2');

      system.removePlayerFromAllRooms(socket as any);

      expect(system.getPlayerRoomName(socket as any)).toBeNull();
      expect(system.getPlayerRoomName(socket2 as any)).toBe('room-1');
    });

    it('should not throw when player is not in any room', () => {
      expect(() => system.removePlayerFromAllRooms(socket as any)).not.toThrow();
    });
  });

  describe('removeRoom()', () => {
    it('removes all sockets from a deleted game room', () => {
      const socket2 = createMinPokerSocketMock('socket-2');
      sockets.set(socket2.id, socket2);
      system.addPlayerToRoom(socket as any, 'room-1');
      system.addPlayerToRoom(socket2 as any, 'room-1');

      system.removeRoom('room-1');

      expect(roomEmit).toHaveBeenCalledWith(
        MinPokerEvent.MatchUnavailable,
        expect.objectContaining({ matchId: 'room-1' }),
      );
      expect(roomEmit.mock.invocationCallOrder[0]).toBeLessThan(socket.leave.mock.invocationCallOrder[0]);
      expect(socket.leave).toHaveBeenCalledWith('room-1');
      expect(socket2.leave).toHaveBeenCalledWith('room-1');
      expect(system.getPlayerRoomName(socket as any)).toBeNull();
      expect(system.getPlayerRoomName(socket2 as any)).toBeNull();
    });

    describe('disconnectPlayerById()', () => {
      it('disconnects only sockets bound to the deleted account', () => {
        const otherSocket = createMinPokerSocketMock('socket-2');
        sockets.set(otherSocket.id, otherSocket);
        otherSocket.data.principalKey = 'account:other-user';
        socket.data.principalKey = 'account:deleted-user';
        system.addPlayerToRoom(socket as any, 'room-1');
        system.addPlayerToRoom(otherSocket as any, 'room-1');

        system.disconnectPlayerById('account:deleted-user');

        expect(socket.disconnect).toHaveBeenCalledWith(true);
        expect(socket.leave).toHaveBeenCalledWith('room-1');
        expect(otherSocket.disconnect).not.toHaveBeenCalled();
        expect(system.getPlayerRoomName(otherSocket as any)).toBe('room-1');
      });
    });
  });
});
