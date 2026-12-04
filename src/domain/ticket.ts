import { DomainValidationError } from './errors.js';
import type { TicketEvent } from './events.js';
import { Priority, type PriorityCode } from './priority.js';
import type { SlaPolicy } from './sla-policy.js';

export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 5000;

export type TicketStatus = 'aberto';

export interface OpenTicketProps {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  openedAt: Date;
  slaPolicy: SlaPolicy;
}

/** Representação plana usada pela persistência. */
export interface TicketSnapshot {
  id: string;
  title: string;
  description: string;
  priority: PriorityCode;
  status: TicketStatus;
  openedAt: string;
  slaDueAt: string;
}

function requireText(field: string, value: string, max: number): string {
  const text = value.trim();
  if (text.length === 0) {
    throw new DomainValidationError(`${field} é obrigatório`);
  }
  if (text.length > max) {
    throw new DomainValidationError(`${field} deve ter no máximo ${max} caracteres`);
  }
  return text;
}

/** Agregado raiz do contexto Atendimento. */
export class Ticket {
  private events: TicketEvent[] = [];

  private constructor(
    readonly id: string,
    readonly title: string,
    readonly description: string,
    readonly priority: Priority,
    readonly status: TicketStatus,
    private readonly openedAtMs: number,
    private readonly slaDueAtMs: number,
  ) {}

  get openedAt(): Date {
    return new Date(this.openedAtMs);
  }

  get slaDueAt(): Date {
    return new Date(this.slaDueAtMs);
  }

  static open(props: OpenTicketProps): Ticket {
    const title = requireText('título', props.title, TITLE_MAX_LENGTH);
    const description = requireText('descrição', props.description, DESCRIPTION_MAX_LENGTH);
    const slaDueAt = props.slaPolicy.dueAt(props.priority, props.openedAt);

    const ticket = new Ticket(
      props.id,
      title,
      description,
      props.priority,
      'aberto',
      props.openedAt.getTime(),
      slaDueAt.getTime(),
    );
    ticket.events.push({
      type: 'TicketOpened',
      ticketId: ticket.id,
      priority: ticket.priority.code,
      slaDueAt: ticket.slaDueAt,
      occurredAt: ticket.openedAt,
    });
    return ticket;
  }

  /** Reconstrói um chamado já existente (sem gerar eventos). */
  static restore(snapshot: TicketSnapshot): Ticket {
    return new Ticket(
      snapshot.id,
      snapshot.title,
      snapshot.description,
      Priority.parse(snapshot.priority),
      snapshot.status,
      Date.parse(snapshot.openedAt),
      Date.parse(snapshot.slaDueAt),
    );
  }

  /** Entrega os eventos pendentes e limpa a fila. */
  pullEvents(): TicketEvent[] {
    const pending = this.events;
    this.events = [];
    return pending;
  }

  toSnapshot(): TicketSnapshot {
    return {
      id: this.id,
      title: this.title,
      description: this.description,
      priority: this.priority.code,
      status: this.status,
      openedAt: this.openedAt.toISOString(),
      slaDueAt: this.slaDueAt.toISOString(),
    };
  }
}
