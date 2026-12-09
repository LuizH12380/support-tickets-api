import type { DomainEvent } from '../domain/events.js';
import type { Ticket } from '../domain/ticket.js';

/** Porta de persistência de chamados. Implementações: memória (hoje), banco (futuro). */
export interface TicketRepository {
  save(ticket: Ticket): Promise<void>;
  findById(id: string): Promise<Ticket | null>;
  /** Chamados abertos com prazo de SLA anterior a `instant`, por prazo crescente. */
  findOpenDueBefore(instant: Date): Promise<Ticket[]>;
}

/** Fonte do "agora"; injetável para testes determinísticos. */
export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  next(): string;
}

export interface DomainEventPublisher {
  publish(events: readonly DomainEvent[]): Promise<void>;
}
