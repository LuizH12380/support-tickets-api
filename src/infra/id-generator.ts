import { randomUUID } from 'node:crypto';
import type { IdGenerator } from '../application/ports.js';

export class RandomUuidGenerator implements IdGenerator {
  next(): string {
    return randomUUID();
  }
}

/** Ids previsíveis ("t-1", "t-2", ...) para testes. */
export class SequentialIdGenerator implements IdGenerator {
  private counter = 0;

  constructor(private readonly prefix = '') {}

  next(): string {
    this.counter += 1;
    return `${this.prefix}${this.counter}`;
  }
}
