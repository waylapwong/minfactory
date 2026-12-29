import { Injectable } from '@nestjs/common';
import { Socket } from 'socket.io';
import { MinPokerEvent } from '../models/enums/minpoker-event.enum.js';
import { MinPokerUnavailableEvent } from '../models/events/minpoker-unavailable.event.js';

@Injectable()
export class MinPokerRoomSystem {
  /**
   * ROOM NAME -> CLIENT SOCKET IDS
   */
  private readonly rooms: Map<string, Map<string, Socket>> = new Map<string, Map<string, Socket>>();

  public addPlayerToRoom(clientSocket: Socket, roomName: string): void {
    clientSocket.join(roomName);
    if (!this.rooms.has(roomName)) {
      this.rooms.set(roomName, new Map<string, Socket>());
    }
    this.rooms.get(roomName)?.set(clientSocket.id, clientSocket);
  }

  public getPlayerRoomName(client: Socket): string | null {
    for (const [roomName, clients] of this.rooms.entries()) {
      if (clients.has(client.id)) {
        return roomName;
      }
    }
    return null;
  }

  public removePlayerFromAllRooms(clientSocket: Socket): void {
    for (const [roomName, clients] of this.rooms.entries()) {
      if (!clients.has(clientSocket.id)) {
        continue;
      }
      this.removePlayerFromRoom(clientSocket, roomName);
    }
  }

  public disconnectPlayerById(playerId: string): void {
    for (const [roomName, clients] of this.rooms) {
      for (const client of clients.values()) {
        if (client.data.playerId !== playerId) {
          continue;
        }

        this.removePlayerFromRoom(client, roomName);
        client.disconnect(true);
      }
    }
  }

  public removePlayerFromRoom(clientSocket: Socket, roomName: string): void {
    clientSocket.leave(roomName);
    const room: Map<string, Socket> | undefined = this.rooms.get(roomName);
    if (!room) {
      return;
    }
    room.delete(clientSocket.id);
    if (room.size === 0) {
      this.rooms.delete(roomName);
    }
  }

  public removeRoom(roomName: string): void {
    const clients: Map<string, Socket> | undefined = this.rooms.get(roomName);
    if (!clients) {
      return;
    }

    const event: MinPokerUnavailableEvent = new MinPokerUnavailableEvent();
    event.matchId = roomName;
    for (const client of clients.values()) {
      client.emit(MinPokerEvent.MatchUnavailable, event);
      client.leave(roomName);
    }
    this.rooms.delete(roomName);
  }
}
