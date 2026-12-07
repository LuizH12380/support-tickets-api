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

/** Publicado quando a prioridade de um chamado muda de fato (termo ubíquo: "Prioridade alterada"). */
export interface TicketPriorityChanged extends DomainEvent {
  readonly type: 'TicketPriorityChanged';
  readonly ticketId: string;
  readonly from: PriorityCode;
  readonly to: PriorityCode;
  readonly reason: string | null;
  readonly previousSlaDueAt: Date;
  readonly slaDueAt: Date;
}

export type TicketEvent = TicketOpened | TicketPriorityChanged;
