import { Priority } from '../domain/priority.js';
import type { SlaPolicy } from '../domain/sla-policy.js';
import { TicketNotFoundError } from './get-ticket.js';
import type { Clock, DomainEventPublisher, TicketRepository } from './ports.js';
import { toView, type TicketView } from './ticket-view.js';

export interface ChangeTicketPriorityInput {
  ticketId: string;
  priority: string;
  reason?: string;
}

export interface ChangeTicketPriorityDeps {
  repository: TicketRepository;
  events: DomainEventPublisher;
  clock: Clock;
  slaPolicy: SlaPolicy;
}

/** Caso de uso: mudar a prioridade de um chamado (recalcula o prazo de SLA e registra histórico). */
export class ChangeTicketPriority {
  constructor(private readonly deps: ChangeTicketPriorityDeps) {}

  async execute(input: ChangeTicketPriorityInput): Promise<TicketView> {
    const priority = Priority.parse(input.priority);
    const ticket = await this.deps.repository.findById(input.ticketId);
    if (!ticket) {
      throw new TicketNotFoundError(input.ticketId);
    }

    const now = this.deps.clock.now();
    ticket.changePriority({
      priority,
      changedAt: now,
      slaPolicy: this.deps.slaPolicy,
      ...(input.reason === undefined ? {} : { reason: input.reason }),
    });

    const events = ticket.pullEvents();
    if (events.length > 0) {
      await this.deps.repository.save(ticket);
      await this.deps.events.publish(events);
    }
    return toView(ticket, now);
  }
}
