import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NEVER, TimeoutError, of } from 'rxjs';
import { MinFactoryApiService } from '../../../core/generated';
import { MINFACTORY_API_SERVICE_MOCK } from '../mocks/minfactory-api.service.mock';
import { MinFactoryHealthRepository } from './minfactory-health.repository';

describe('MinFactoryHealthRepository', () => {
  let repository: MinFactoryHealthRepository;

  beforeEach(() => {
    MINFACTORY_API_SERVICE_MOCK.getHealth.mockReset().mockReturnValue(of(undefined));

    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        MinFactoryHealthRepository,
        { provide: MinFactoryApiService, useValue: MINFACTORY_API_SERVICE_MOCK },
      ],
    });

    repository = TestBed.inject(MinFactoryHealthRepository);
  });

  it('should check service health via API service', async () => {
    await repository.check();

    expect(MINFACTORY_API_SERVICE_MOCK.getHealth).toHaveBeenCalled();
  });

  it('should fail a REST request after the platform timeout', async () => {
    MINFACTORY_API_SERVICE_MOCK.getHealth.mockReturnValue(NEVER);
    vi.useFakeTimers();

    try {
      const request: Promise<void> = repository.check();
      const requestError: Promise<void> = expect(request).rejects.toBeInstanceOf(TimeoutError);
      await vi.advanceTimersByTimeAsync(10_000);
      await requestError;
    } finally {
      vi.useRealTimers();
    }
  });
});
