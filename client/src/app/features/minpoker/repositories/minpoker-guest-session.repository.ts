import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ENVIRONMENT } from '../../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class MinPokerGuestSessionRepository {
  constructor(private readonly httpClient: HttpClient) {}

  public async ensureSession(): Promise<void> {
    const url: string = `${ENVIRONMENT.API_BASE_PATH.replace(/\/$/, '')}/minpoker/guest-session`;
    await firstValueFrom(
      this.httpClient.post<void>(
        url,
        {},
        {
          headers: new HttpHeaders({ 'X-Request-Id': globalThis.crypto.randomUUID() }),
          withCredentials: true,
        },
      ),
    );
  }
}
