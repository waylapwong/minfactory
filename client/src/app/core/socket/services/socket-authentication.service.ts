import { DestroyRef, Injectable } from '@angular/core';
import { Socket } from 'ngx-socket-io';
import { Subscription } from 'rxjs';
import { AuthenticationService } from '../../authentication/services/authentication.service';
import { LoggerService } from '../../logging/services/logger.service';
import { RoutingService } from '../../routing/services/routing.service';
import { SocketCommandOutcome, sendSocketCommand } from '../socket-ack';
import { SocketAuthenticationCommand } from '../enums/socket-authentication-command.enum';

interface SocketAuthenticationRegistration {
  handshakeToken: string | null;
  latestToken: string | null;
  onConnect: () => void;
  onDisconnect: (reason: string) => void;
}

@Injectable({
  providedIn: 'root',
})
export class SocketAuthenticationService {
  private readonly logger: LoggerService = new LoggerService(SocketAuthenticationService.name);
  private readonly sockets: Map<Socket, SocketAuthenticationRegistration> = new Map<
    Socket,
    SocketAuthenticationRegistration
  >();
  private updateQueue: Promise<void> = Promise.resolve();

  constructor(
    private readonly authenticationService: AuthenticationService,
    private readonly routingService: RoutingService,
    private readonly destroyRef: DestroyRef,
  ) {
    const subscription: Subscription = this.authenticationService.idTokenChanges.subscribe({
      next: () => {
        this.queueAuthenticationUpdate();
      },
      error: (error: unknown) => {
        this.failClosed(error);
      },
    });
    this.destroyRef.onDestroy(() => {
      subscription.unsubscribe();
    });
  }

  public async connect(socket: Socket, requiresUser: boolean, abortSignal?: AbortSignal): Promise<void> {
    if (abortSignal?.aborted) {
      return;
    }

    let idToken: string | null;
    try {
      idToken = await this.authenticationService.getIdToken();
    } catch (error: unknown) {
      if (abortSignal?.aborted) {
        return;
      }
      this.logger.error(
        `Unable to load Firebase token for socket connection: ${error instanceof Error ? error.message : String(error)}`,
      );
      this.routingService.navigateToHomePage();
      return;
    }

    if (abortSignal?.aborted) {
      return;
    }

    if (requiresUser && !idToken) {
      this.logger.warn('Socket connection requires an authenticated user');
      this.routingService.navigateToLogin();
      return;
    }

    this.unregister(socket);
    const registration: SocketAuthenticationRegistration = {
      handshakeToken: idToken,
      latestToken: idToken,
      onConnect: () => {
        if (registration.latestToken !== registration.handshakeToken) {
          this.queueAuthenticationUpdate();
        }
      },
      onDisconnect: (reason: string) => {
        this.unregister(socket);
        if (reason === 'io server disconnect') {
          this.logger.warn('Socket disconnected by server after access was denied');
          this.routingService.navigateToHomePage();
        }
      },
    };

    this.sockets.set(socket, registration);
    try {
      socket.ioSocket.auth = { token: idToken };
      socket.on('connect', registration.onConnect);
      socket.on('disconnect', registration.onDisconnect);
      if (abortSignal?.aborted) {
        this.unregister(socket);
        return;
      }
      socket.connect();
    } catch (error: unknown) {
      this.unregister(socket);
      this.logger.error(
        `Unable to open authenticated socket connection: ${error instanceof Error ? error.message : String(error)}`,
      );
      this.routingService.navigateToHomePage();
    }
  }

  public disconnect(socket: Socket): void {
    this.unregister(socket);
    socket.disconnect();
  }

  private queueAuthenticationUpdate(): void {
    this.updateQueue = this.updateQueue
      .then(() => this.updateRegisteredSockets())
      .catch((error: unknown) => {
        this.failClosed(error);
      });
  }

  private async updateRegisteredSockets(): Promise<void> {
    const idToken: string | null = await this.authenticationService.getIdToken();
    for (const [socket, registration] of this.sockets) {
      registration.latestToken = idToken;
      socket.ioSocket.auth = { token: idToken };

      if (!socket.ioSocket.connected) {
        registration.handshakeToken = idToken;
        continue;
      }
      if (registration.handshakeToken === idToken) {
        continue;
      }

      const outcome: SocketCommandOutcome = await sendSocketCommand(
        socket.ioSocket,
        SocketAuthenticationCommand.Update,
        {
          idToken,
        },
      );
      if (outcome.status === 'success') {
        registration.handshakeToken = idToken;
        continue;
      }

      this.logger.warn(
        `Socket authentication update ended with ${outcome.status}${'code' in outcome ? ` (${outcome.code})` : ''}`,
      );
      this.disconnect(socket);
      if (outcome.status === 'rejected') {
        this.routingService.navigateToHomePage();
      }
    }
  }

  private failClosed(error: unknown): void {
    this.logger.error(
      `Socket authentication state could not be verified: ${error instanceof Error ? error.message : String(error)}`,
    );
    for (const socket of this.sockets.keys()) {
      this.disconnect(socket);
    }
    this.routingService.navigateToHomePage();
  }

  private unregister(socket: Socket): void {
    const registration: SocketAuthenticationRegistration | undefined = this.sockets.get(socket);
    if (!registration) {
      return;
    }

    socket.off('connect', registration.onConnect);
    socket.off('disconnect', registration.onDisconnect);
    this.sockets.delete(socket);
  }
}
