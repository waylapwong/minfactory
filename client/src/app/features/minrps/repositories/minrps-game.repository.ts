import { Injectable } from '@angular/core';
import { Observable, firstValueFrom, timeout } from 'rxjs';
import { MinRPSApiService, MinRpsCreateGameDto, MinRpsGameDto } from '../../../core/generated';

const REST_REQUEST_TIMEOUT_MS: number = 10_000;

@Injectable({
  providedIn: 'root',
})
export class MinRpsGameRepository {
  constructor(private readonly apiService: MinRPSApiService) {}

  public async create(name: string): Promise<MinRpsGameDto> {
    const dto: MinRpsCreateGameDto = { name };
    return await this.firstResponse(this.apiService.createMinRpsGame('', dto));
  }

  public async delete(id: string): Promise<void> {
    return await this.firstResponse(this.apiService.deleteMinRpsGame(id, ''));
  }

  public async get(id: string): Promise<MinRpsGameDto> {
    return await this.firstResponse(this.apiService.getMinRpsGame(id, ''));
  }

  public async getAll(): Promise<MinRpsGameDto[]> {
    return await this.firstResponse(this.apiService.getAllMinRpsGames(''));
  }

  private async firstResponse<T>(response: Observable<T>): Promise<T> {
    return await firstValueFrom(response.pipe(timeout({ first: REST_REQUEST_TIMEOUT_MS })));
  }
}
