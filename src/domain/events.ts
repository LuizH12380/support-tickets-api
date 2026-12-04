import type { PriorityCode } from './priority.js';

export interface DomainEvent {
  readonly type: string;
  readonly occurredAt: Date;
}

/** Publicado quando um chamado é aberto (Published Language para Notificações/Relatórios). */
export interface TicketOpened extends DomainEvent {
  readonly type: 'TicketOpened';
  readonly ticketId: string;
  readonly priority: PriorityCode;
  readonly slaDueAt: Date;
}

export type TicketEvent = TicketOpened;
