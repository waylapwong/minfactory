import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { MinFactoryApiService } from '../../../core/generated';

@Injectable({
  providedIn: 'root',
})
export class MinFactoryHealthRepository {
  constructor(private readonly apiService: MinFactoryApiService) {}

  public async check(): Promise<void> {
    await firstValueFrom(this.apiService.getHealth());
  }
}
