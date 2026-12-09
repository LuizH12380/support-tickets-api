import { DomainValidationError, TicketClosedError } from './errors.js';
import type { TicketEvent } from './events.js';
import { Priority, type PriorityCode } from './priority.js';
import type { SlaPolicy } from './sla-policy.js';

export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 5000;
export const REASON_MAX_LENGTH = 500;

export const TICKET_STATUSES = ['aberto', 'fechado'] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export interface OpenTicketProps {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  openedAt: Date;
  slaPolicy: SlaPolicy;
}

export interface ChangePriorityProps {
  priority: Priority;
  changedAt: Date;
  slaPolicy: SlaPolicy;
  /** Motivo opcional da mudança (1 a 500 caracteres quando informado). */
  reason?: string;
}

export interface CloseTicketProps {
  closedAt: Date;
}

/** Uma entrada do histórico de prioridade (datas em ISO 8601 UTC). */
export interface PriorityChange {
  from: PriorityCode;
  to: PriorityCode;
  reason: string | null;
  changedAt: string;
  previousSlaDueAt: string;
  slaDueAt: string;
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
  priorityHistory: PriorityChange[];
  /** Instante do fechamento; `null` enquanto o chamado está aberto. */
  closedAt: string | null;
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
    private currentPriority: Priority,
    private currentStatus: TicketStatus,
    private readonly openedAtMs: number,
    private slaDueAtMs: number,
    private readonly history: PriorityChange[],
    private closedAtMs: number | null,
  ) {}

  get status(): TicketStatus {
    return this.currentStatus;
  }

  get closedAt(): Date | null {
    return this.closedAtMs === null ? null : new Date(this.closedAtMs);
  }

  get priority(): Priority {
    return this.currentPriority;
  }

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
      [],
      null,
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

  /**
   * Muda a prioridade e recalcula o prazo de SLA a partir da abertura (ADR 0002).
   * Pedir a prioridade atual é no-op: sem histórico e sem evento.
   * Chamado fechado não aceita mudança de prioridade (ADR 0003).
   */
  changePriority(props: ChangePriorityProps): void {
    if (this.currentStatus === 'fechado') {
      throw new TicketClosedError(this.id);
    }
    const reason =
      props.reason === undefined ? null : requireText('motivo', props.reason, REASON_MAX_LENGTH);
    if (props.priority.equals(this.currentPriority)) {
      return;
    }

    const from = this.currentPriority;
    const previousSlaDueAt = this.slaDueAt;
    const slaDueAt = props.slaPolicy.dueAt(props.priority, this.openedAt);

    this.currentPriority = props.priority;
    this.slaDueAtMs = slaDueAt.getTime();
    this.history.push({
      from: from.code,
      to: props.priority.code,
      reason,
      changedAt: props.changedAt.toISOString(),
      previousSlaDueAt: previousSlaDueAt.toISOString(),
      slaDueAt: slaDueAt.toISOString(),
    });
    this.events.push({
      type: 'TicketPriorityChanged',
      ticketId: this.id,
      from: from.code,
      to: props.priority.code,
      reason,
      previousSlaDueAt,
      slaDueAt,
      occurredAt: new Date(props.changedAt.getTime()),
    });
  }

  /**
   * Fecha o chamado no instante informado e registra `TicketClosed`.
   * Fechar um chamado já fechado é no-op: mantém o `closedAt` original e não gera evento.
   */
  close(props: CloseTicketProps): void {
    if (this.currentStatus === 'fechado') {
      return;
    }
    this.currentStatus = 'fechado';
    this.closedAtMs = props.closedAt.getTime();
    this.events.push({
      type: 'TicketClosed',
      ticketId: this.id,
      closedAt: new Date(this.closedAtMs),
      slaDueAt: this.slaDueAt,
      slaBreached: this.isSlaBreached(props.closedAt),
      occurredAt: new Date(this.closedAtMs),
    });
  }

  /**
   * SLA estourado: o prazo passou antes do fechamento ou, se o chamado está aberto, antes de
   * `now`. No instante exato do prazo ainda não está estourado (ADR 0003).
   */
  isSlaBreached(now: Date): boolean {
    const reference = this.closedAtMs ?? now.getTime();
    return reference > this.slaDueAtMs;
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
      // Snapshots gravados antes do histórico existir não têm o campo.
      (snapshot.priorityHistory ?? []).map((entry) => ({ ...entry })),
      // Snapshots gravados antes do fechamento existir não têm o campo.
      snapshot.closedAt ? Date.parse(snapshot.closedAt) : null,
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
      priorityHistory: this.history.map((entry) => ({ ...entry })),
      closedAt: this.closedAt?.toISOString() ?? null,
    };
  }
}
