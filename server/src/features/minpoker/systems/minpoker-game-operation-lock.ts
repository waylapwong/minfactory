import { Injectable } from '@nestjs/common';

interface LockEntry {
  tail: Promise<void>;
  operationCount: number;
}

@Injectable()
export class MinPokerGameOperationLock {
  private readonly locks: Map<string, LockEntry> = new Map<string, LockEntry>();

  public async runExclusive<T>(gameId: string, operation: () => Promise<T> | T): Promise<T> {
    const lockKey: string = gameId.toLowerCase();
    let entry: LockEntry | undefined = this.locks.get(lockKey);
    if (!entry) {
      entry = { tail: Promise.resolve(), operationCount: 0 };
      this.locks.set(lockKey, entry);
    }

    entry.operationCount++;
    const previousOperation: Promise<void> = entry.tail;
    let releaseOperation: () => void = () => undefined;
    entry.tail = new Promise<void>((resolve) => {
      releaseOperation = resolve;
    });

    await previousOperation;
    try {
      return await operation();
    } finally {
      releaseOperation();
      entry.operationCount--;
      if (entry.operationCount === 0 && this.locks.get(lockKey) === entry) {
        this.locks.delete(lockKey);
      }
    }
  }
}
