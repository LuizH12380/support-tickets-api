import type { Ticket, TicketSnapshot } from '../domain/ticket.js';

/** Dados de saída dos casos de uso (DTO serializável). */
export interface TicketView extends TicketSnapshot {
  /** Calculado na leitura com o relógio (ADR 0003); não é armazenado. */
  slaBreached: boolean;
}

export function toView(ticket: Ticket, now: Date): TicketView {
  return { ...ticket.toSnapshot(), slaBreached: ticket.isSlaBreached(now) };
}
