import { TicketNotFoundError } from './get-ticket.js';
import type { Clock, DomainEventPublisher, TicketRepository } from './ports.js';
import { toView, type TicketView } from './ticket-view.js';

export interface CloseTicketDeps {
  repository: TicketRepository;
  events: DomainEventPublisher;
  clock: Clock;
}

/** Caso de uso: fechar chamado (idempotente: fechar de novo não muda nada). */
export class CloseTicket {
  constructor(private readonly deps: CloseTicketDeps) {}

  async execute(ticketId: string): Promise<TicketView> {
    const ticket = await this.deps.repository.findById(ticketId);
    if (!ticket) {
      throw new TicketNotFoundError(ticketId);
    }

    const now = this.deps.clock.now();
    ticket.close({ closedAt: now });

    const events = ticket.pullEvents();
    if (events.length > 0) {
      await this.deps.repository.save(ticket);
      await this.deps.events.publish(events);
    }
    return toView(ticket, now);
  }
}
