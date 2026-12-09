import { beforeEach, describe, expect, it } from 'vitest';
import { ChangeTicketPriority } from '../../src/application/change-ticket-priority.js';
import { TicketNotFoundError } from '../../src/application/get-ticket.js';
import { OpenTicket } from '../../src/application/open-ticket.js';
import { DomainValidationError } from '../../src/domain/errors.js';
import { defaultSlaPolicy } from '../../src/domain/sla-policy.js';
import { FixedClock } from '../../src/infra/clock.js';
import { InMemoryEventPublisher } from '../../src/infra/events/in-memory-event-publisher.js';
import { SequentialIdGenerator } from '../../src/infra/id-generator.js';
import { InMemoryTicketRepository } from '../../src/infra/persistence/in-memory-ticket-repository.js';

describe('ChangeTicketPriority', () => {
  let repository: InMemoryTicketRepository;
  let events: InMemoryEventPublisher;
  let clock: FixedClock;
  let openTicket: OpenTicket;
  let changePriority: ChangeTicketPriority;

  beforeEach(() => {
    repository = new InMemoryTicketRepository();
    events = new InMemoryEventPublisher();
    clock = new FixedClock(new Date('2026-01-10T09:00:00Z'));
    const deps = {
      repository,
      events,
      clock,
      ids: new SequentialIdGenerator('t-'),
      slaPolicy: defaultSlaPolicy,
    };
    openTicket = new OpenTicket(deps);
    changePriority = new ChangeTicketPriority(deps);
  });

  async function openLow() {
    const view = await openTicket.execute({ title: 'VPN', description: 'Cai', priority: 'baixa' });
    events.published.length = 0;
    return view;
  }

  it('muda a prioridade, persiste e publica TicketPriorityChanged', async () => {
    const opened = await openLow();
    clock.set(new Date('2026-01-10T10:00:00Z'));

    const view = await changePriority.execute({
      ticketId: opened.id,
      priority: 'alta',
      reason: 'Afeta o faturamento',
    });

    expect(view).toMatchObject({
      id: 't-1',
      priority: 'alta',
      slaDueAt: '2026-01-10T17:00:00.000Z',
      priorityHistory: [
        {
          from: 'baixa',
          to: 'alta',
          reason: 'Afeta o faturamento',
          changedAt: '2026-01-10T10:00:00.000Z',
        },
      ],
    });
    const { slaBreached, ...stored } = view;
    expect(slaBreached).toBe(false);
    expect((await repository.findById(opened.id))?.toSnapshot()).toEqual(stored);
    expect(events.published.map((e) => e.type)).toEqual(['TicketPriorityChanged']);
  });

  it('não publica nada quando a prioridade é a mesma', async () => {
    const opened = await openLow();
    const view = await changePriority.execute({ ticketId: opened.id, priority: 'baixa' });
    expect(view).toEqual(opened);
    expect(events.published).toEqual([]);
  });

  it('falha com TicketNotFoundError para id desconhecido', async () => {
    await expect(
      changePriority.execute({ ticketId: 'nao-existe', priority: 'alta' }),
    ).rejects.toThrow(TicketNotFoundError);
  });

  it('não persiste nem publica quando a prioridade é inválida', async () => {
    const opened = await openLow();
    await expect(
      changePriority.execute({ ticketId: opened.id, priority: 'urgente' }),
    ).rejects.toThrow(DomainValidationError);
    expect((await repository.findById(opened.id))?.priority.code).toBe('baixa');
    expect(events.published).toEqual([]);
  });
});
