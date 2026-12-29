import { Injectable } from '@nestjs/common';
import { Namespace as SocketIONamespace } from 'socket.io';
import { MinPokerEvent } from '../models/enums/minpoker-event.enum.js';
import { MinPokerUnavailableEvent } from '../models/events/minpoker-unavailable.event.js';
import { MinPokerSocket } from '../models/minpoker-socket-data.js';

@Injectable()
export class MinPokerRoomSystem {
  private namespace: SocketIONamespace | null = null;

  public setNamespace(namespace: SocketIONamespace): void {
    this.namespace = namespace;
  }

  public addPlayerToRoom(clientSocket: MinPokerSocket, roomName: string): void {
    clientSocket.join(roomName);
    clientSocket.data.matchId = roomName;
  }

  public disconnectPlayerById(principalKey: string, exceptSocketId?: string): void {
    for (const socket of this.getNamespace().sockets.values()) {
      const clientSocket: MinPokerSocket = socket as MinPokerSocket;
      if (clientSocket.data.principalKey !== principalKey || clientSocket.id === exceptSocketId) {
        continue;
      }

      this.removePlayerFromAllRooms(clientSocket);
      clientSocket.disconnect(true);
    }
  }

  public getPlayerRoomName(clientSocket: MinPokerSocket): string | null {
    return clientSocket.data.matchId ?? null;
  }

  public hasActiveConnection(principalKey: string, roomName?: string): boolean {
    for (const socket of this.getNamespace().sockets.values()) {
      const clientSocket: MinPokerSocket = socket as MinPokerSocket;
      if (
        clientSocket.connected &&
        clientSocket.data.principalKey === principalKey &&
        (!roomName || clientSocket.rooms.has(roomName))
      ) {
        return true;
      }
    }
    return false;
  }

  public removePlayerFromAllRooms(clientSocket: MinPokerSocket): void {
    const roomName: string | null = this.getPlayerRoomName(clientSocket);
    if (roomName) {
      this.removePlayerFromRoom(clientSocket, roomName);
    }
  }

  public removePlayerFromRoom(clientSocket: MinPokerSocket, roomName: string): void {
    clientSocket.leave(roomName);
    if (clientSocket.data.matchId === roomName) {
      clientSocket.data.matchId = undefined;
      clientSocket.data.participantId = undefined;
    }
  }

  public removeRoom(roomName: string): void {
    const namespace: SocketIONamespace = this.getNamespace();
    const event: MinPokerUnavailableEvent = new MinPokerUnavailableEvent();
    event.matchId = roomName;
    namespace.to(roomName).emit(MinPokerEvent.MatchUnavailable, event);

    for (const socket of namespace.sockets.values()) {
      const clientSocket: MinPokerSocket = socket as MinPokerSocket;
      if (clientSocket.rooms.has(roomName)) {
        this.removePlayerFromRoom(clientSocket, roomName);
      }
    }
  }

  private getNamespace(): SocketIONamespace {
    if (!this.namespace) {
      throw new Error('MinPoker Socket.IO namespace is not initialized');
    }
    return this.namespace;
  }
}
