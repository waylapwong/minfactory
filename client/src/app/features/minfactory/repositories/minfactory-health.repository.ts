import { Injectable } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { MinFactoryApiService } from '../../../core/generated';

const REST_REQUEST_TIMEOUT_MS: number = 10_000;

@Injectable({
  providedIn: 'root',
})
export class MinFactoryHealthRepository {
  constructor(private readonly apiService: MinFactoryApiService) {}

  public async check(): Promise<void> {
    await firstValueFrom(this.apiService.getHealth().pipe(timeout({ first: REST_REQUEST_TIMEOUT_MS })));
  }
}
