import { MinFactoryAccountDeletionService } from './minfactory-account-deletion.service.js';

describe('MinFactoryAccountDeletionService', () => {
  let service: MinFactoryAccountDeletionService;

  beforeEach(() => {
    service = new MinFactoryAccountDeletionService();
  });

  afterEach(() => vi.clearAllMocks());

  describe('deleteUserResources()', () => {
    it('runs registered feature cleanups sequentially', async () => {
      const completed: string[] = [];
      service.registerCleanup('minpoker', async () => {
        await Promise.resolve();
        completed.push('minpoker');
      });
      service.registerCleanup('minadvent', async () => {
        await Promise.resolve();
        completed.push('minadvent');
      });

      await service.deleteUserResources('user-1', 'request-1');

      expect(completed).toEqual(['minpoker', 'minadvent']);
    });

    it('stops and propagates cleanup failures', async () => {
      const failure = new Error('Cleanup failed');
      const laterCleanup = vi.fn();
      service.registerCleanup('minpoker', () => Promise.reject(failure));
      service.registerCleanup('minadvent', () => Promise.resolve().then(laterCleanup));

      await expect(service.deleteUserResources('user-1', 'request-1')).rejects.toBe(failure);
      expect(laterCleanup).not.toHaveBeenCalled();
    });
  });
});
