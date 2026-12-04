import type { TicketRepository } from './ports.js';
import { toView, type TicketView } from './ticket-view.js';

export class TicketNotFoundError extends Error {
  constructor(readonly ticketId: string) {
    super(`chamado não encontrado: ${ticketId}`);
    this.name = 'TicketNotFoundError';
  }
}

/** Caso de uso: consultar chamado por id. */
export class GetTicket {
  constructor(private readonly deps: { repository: TicketRepository }) {}

  async execute(id: string): Promise<TicketView> {
    const ticket = await this.deps.repository.findById(id);
    if (!ticket) {
      throw new TicketNotFoundError(id);
    }
    return toView(ticket);
  }
}
