// SPDX-License-Identifier: AGPL-3.0-only
// Process-local admission gate: synchronous acquisition, idempotent release.
export class OpeningGate {
  private readonly active = new Set<string>();
  private readonly capacity: number;
  constructor(capacity = 2) {
    if (!Number.isSafeInteger(capacity) || capacity < 1) throw Error('Invalid opening capacity');
    this.capacity = capacity;
  }
  acquire(key: string): (() => void) | undefined {
    if (this.active.has(key) || this.active.size >= this.capacity) return undefined;
    this.active.add(key);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.active.delete(key);
    };
  }
}
