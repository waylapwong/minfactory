import { ApplicationRef, Injectable } from '@angular/core';
import { Socket, SocketIoConfig } from 'ngx-socket-io';
import { ENVIRONMENT } from '../../../../environments/environment';
import { sendSocketCommand, SocketCommandOutcome } from '../../../core/socket/socket-ack';

@Injectable({
  providedIn: 'root',
})
export class MinPokerSocketRepository extends Socket {
  constructor(appRef: ApplicationRef) {
    super(MINPOKER_SOCKET_CONFIG, appRef);
  }

  public sendCommand(event: string, command: object): Promise<SocketCommandOutcome> {
    return sendSocketCommand(this.ioSocket, event, command);
  }
}

const MINPOKER_SOCKET_CONFIG: SocketIoConfig = {
  url: `${ENVIRONMENT.API_BASE_PATH}/minpoker`,
  options: {
    autoConnect: false,
    reconnection: false,
    withCredentials: true,
  },
};
