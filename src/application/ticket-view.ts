import type { Ticket, TicketSnapshot } from '../domain/ticket.js';

/** Dados de saída dos casos de uso (DTO serializável). */
export type TicketView = TicketSnapshot;

export function toView(ticket: Ticket): TicketView {
  return ticket.toSnapshot();
}
