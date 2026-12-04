import type { Clock } from '../application/ports.js';

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}

/** Relógio parado, ajustável — usado em testes e cenários BDD. */
export class FixedClock implements Clock {
  private current: number;

  constructor(initial: Date) {
    this.current = initial.getTime();
  }

  now(): Date {
    return new Date(this.current);
  }

  set(instant: Date): void {
    this.current = instant.getTime();
  }
}
