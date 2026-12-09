import { beforeEach, describe, expect, it } from 'vitest';
import { OpenTicket } from '../../src/application/open-ticket.js';
import { GetTicket, TicketNotFoundError } from '../../src/application/get-ticket.js';
import { DomainValidationError } from '../../src/domain/errors.js';
import { defaultSlaPolicy } from '../../src/domain/sla-policy.js';
import { FixedClock } from '../../src/infra/clock.js';
import { InMemoryTicketRepository } from '../../src/infra/persistence/in-memory-ticket-repository.js';
import { InMemoryEventPublisher } from '../../src/infra/events/in-memory-event-publisher.js';
import { SequentialIdGenerator } from '../../src/infra/id-generator.js';

describe('casos de uso de chamado', () => {
  let repository: InMemoryTicketRepository;
  let events: InMemoryEventPublisher;
  let openTicket: OpenTicket;
  let getTicket: GetTicket;

  beforeEach(() => {
    repository = new InMemoryTicketRepository();
    events = new InMemoryEventPublisher();
    const deps = {
      repository,
      events,
      clock: new FixedClock(new Date('2026-01-10T09:00:00Z')),
      ids: new SequentialIdGenerator('t-'),
      slaPolicy: defaultSlaPolicy,
    };
    openTicket = new OpenTicket(deps);
    getTicket = new GetTicket(deps);
  });

  it('abre, guarda e publica o evento', async () => {
    const view = await openTicket.execute({
      title: 'Sem acesso ao e-mail',
      description: 'Senha expirada',
      priority: 'média',
    });

    expect(view).toEqual({
      id: 't-1',
      title: 'Sem acesso ao e-mail',
      description: 'Senha expirada',
      priority: 'media',
      status: 'aberto',
      openedAt: '2026-01-10T09:00:00.000Z',
      slaDueAt: '2026-01-11T09:00:00.000Z',
      priorityHistory: [],
      closedAt: null,
      slaBreached: false,
    });
    expect(await repository.count()).toBe(1);
    expect(events.published.map((e) => e.type)).toEqual(['TicketOpened']);
  });

  it('não guarda nem publica nada quando a entrada é inválida', async () => {
    await expect(
      openTicket.execute({ title: 'Ok', description: 'Ok', priority: 'urgente' }),
    ).rejects.toThrow(DomainValidationError);
    expect(await repository.count()).toBe(0);
    expect(events.published).toEqual([]);
  });

  it('consulta um chamado existente', async () => {
    const opened = await openTicket.execute({ title: 'A', description: 'B', priority: 'baixa' });
    expect(await getTicket.execute(opened.id)).toEqual(opened);
  });

  it('falha com TicketNotFoundError para id desconhecido', async () => {
    await expect(getTicket.execute('nao-existe')).rejects.toThrow(TicketNotFoundError);
  });
});
