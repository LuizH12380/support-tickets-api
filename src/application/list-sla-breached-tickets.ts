import type { Clock, TicketRepository } from './ports.js';
import { toView, type TicketView } from './ticket-view.js';

/** Caso de uso: listar chamados abertos com SLA estourado, do mais atrasado ao menos atrasado. */
export class ListSlaBreachedTickets {
  constructor(private readonly deps: { repository: TicketRepository; clock: Clock }) {}

  async execute(): Promise<TicketView[]> {
    const now = this.deps.clock.now();
    const tickets = await this.deps.repository.findOpenDueBefore(now);
    return tickets.map((ticket) => toView(ticket, now));
  }
}
