import type { DomainEventPublisher } from '../../application/ports.js';
import type { DomainEvent } from '../../domain/events.js';

/** Guarda os eventos publicados. Substituível por fila/broker quando houver consumidores reais. */
export class InMemoryEventPublisher implements DomainEventPublisher {
  readonly published: DomainEvent[] = [];

  async publish(events: readonly DomainEvent[]): Promise<void> {
    this.published.push(...events);
  }
}
