import { Priority } from '../domain/priority.js';
import type { SlaPolicy } from '../domain/sla-policy.js';
import { Ticket } from '../domain/ticket.js';
import type { Clock, DomainEventPublisher, IdGenerator, TicketRepository } from './ports.js';
import { toView, type TicketView } from './ticket-view.js';

export interface OpenTicketInput {
  title: string;
  description: string;
  priority: string;
}

export interface OpenTicketDeps {
  repository: TicketRepository;
  events: DomainEventPublisher;
  clock: Clock;
  ids: IdGenerator;
  slaPolicy: SlaPolicy;
}

/** Caso de uso: abrir chamado. */
export class OpenTicket {
  constructor(private readonly deps: OpenTicketDeps) {}

  async execute(input: OpenTicketInput): Promise<TicketView> {
    const ticket = Ticket.open({
      id: this.deps.ids.next(),
      title: input.title,
      description: input.description,
      priority: Priority.parse(input.priority),
      openedAt: this.deps.clock.now(),
      slaPolicy: this.deps.slaPolicy,
    });
    await this.deps.repository.save(ticket);
    await this.deps.events.publish(ticket.pullEvents());
    return toView(ticket, ticket.openedAt);
  }
}
