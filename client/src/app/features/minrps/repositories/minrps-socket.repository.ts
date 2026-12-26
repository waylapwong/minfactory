import { ApplicationRef, Injectable } from '@angular/core';
import { Socket, SocketIoConfig } from 'ngx-socket-io';
import { ENVIRONMENT } from '../../../../environments/environment';
import { sendSocketCommand, SOCKET_ACK_TIMEOUT_MS, SocketCommandOutcome } from '../../../core/socket/socket-ack';

@Injectable({
  providedIn: 'root',
})
export class MinRpsSocketRepository extends Socket {
  constructor(appRef: ApplicationRef) {
    super(MINRPS_SOCKET_CONFIG, appRef);
  }

  public sendCommand(event: string, command: object): Promise<SocketCommandOutcome> {
    return sendSocketCommand(this.ioSocket, event, command);
  }
}

const MINRPS_SOCKET_CONFIG: SocketIoConfig = {
  url: `${ENVIRONMENT.API_BASE_PATH}/minrps`,
  options: {
    autoConnect: false,
    reconnection: false,
    timeout: SOCKET_ACK_TIMEOUT_MS,
  },
};
