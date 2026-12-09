import { MinRpsGameOperationLock } from './minrps-game-operation-lock.js';

describe('MinRpsGameOperationLock', () => {
  let lock: MinRpsGameOperationLock;

  beforeEach(() => {
    lock = new MinRpsGameOperationLock();
  });

  describe('runExclusive()', () => {
    it('treats UUID capitalization as the same game identifier', async () => {
      let releaseFirstOperation: () => void = () => undefined;
      const firstOperationGate: Promise<void> = new Promise<void>((resolve) => {
        releaseFirstOperation = resolve;
      });
      const operations: string[] = [];

      const firstOperation: Promise<void> = lock.runExclusive('GAME-ID', async () => {
        operations.push('first');
        await firstOperationGate;
      });
      const secondOperation: Promise<void> = lock.runExclusive('game-id', () => {
        operations.push('second');
      });

      await Promise.resolve();
      expect(operations).toEqual(['first']);

      releaseFirstOperation();
      await Promise.all([firstOperation, secondOperation]);
      expect(operations).toEqual(['first', 'second']);
    });

    it('serializes operations for the same game and allows different games to proceed', async () => {
      const operations: string[] = [];
      let releaseFirstOperation: () => void = () => undefined;
      const firstOperationGate: Promise<void> = new Promise<void>((resolve) => {
        releaseFirstOperation = resolve;
      });

      const firstOperation: Promise<void> = lock.runExclusive('game-1', async () => {
        operations.push('first-start');
        await firstOperationGate;
        operations.push('first-end');
      });
      const secondOperation: Promise<void> = lock.runExclusive('game-1', () => {
        operations.push('second');
      });
      const otherGameOperation: Promise<void> = lock.runExclusive('game-2', () => {
        operations.push('other-game');
      });

      await otherGameOperation;
      expect(operations).toEqual(['first-start', 'other-game']);

      releaseFirstOperation();
      await Promise.all([firstOperation, secondOperation]);

      expect(operations).toEqual(['first-start', 'other-game', 'first-end', 'second']);
    });

    it('releases the game lock after a rejected operation', async () => {
      await expect(
        lock.runExclusive('game-1', () => {
          throw new Error('operation failed');
        }),
      ).rejects.toThrow('operation failed');

      await expect(lock.runExclusive('game-1', () => 'completed')).resolves.toBe('completed');
    });
  });
});
