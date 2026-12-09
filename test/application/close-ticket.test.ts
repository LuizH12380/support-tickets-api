import { beforeEach, describe, expect, it } from 'vitest';
import { ChangeTicketPriority } from '../../src/application/change-ticket-priority.js';
import { CloseTicket } from '../../src/application/close-ticket.js';
import { GetTicket, TicketNotFoundError } from '../../src/application/get-ticket.js';
import { ListSlaBreachedTickets } from '../../src/application/list-sla-breached-tickets.js';
import { OpenTicket } from '../../src/application/open-ticket.js';
import { TicketClosedError } from '../../src/domain/errors.js';
import { defaultSlaPolicy } from '../../src/domain/sla-policy.js';
import { FixedClock } from '../../src/infra/clock.js';
import { InMemoryEventPublisher } from '../../src/infra/events/in-memory-event-publisher.js';
import { SequentialIdGenerator } from '../../src/infra/id-generator.js';
import { InMemoryTicketRepository } from '../../src/infra/persistence/in-memory-ticket-repository.js';

describe('fechamento e SLA estourado (casos de uso)', () => {
  let repository: InMemoryTicketRepository;
  let events: InMemoryEventPublisher;
  let clock: FixedClock;
  let openTicket: OpenTicket;
  let closeTicket: CloseTicket;
  let getTicket: GetTicket;
  let changePriority: ChangeTicketPriority;
  let listSlaBreached: ListSlaBreachedTickets;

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
    closeTicket = new CloseTicket(deps);
    getTicket = new GetTicket(deps);
    changePriority = new ChangeTicketPriority(deps);
    listSlaBreached = new ListSlaBreachedTickets(deps);
  });

  async function open(title: string, priority: string) {
    const view = await openTicket.execute({ title, description: 'Detalhe', priority });
    events.published.length = 0;
    return view;
  }

  describe('CloseTicket', () => {
    it('fecha, persiste e publica TicketClosed', async () => {
      const opened = await open('VPN', 'alta');
      clock.set(new Date('2026-01-10T11:00:00Z'));

      const view = await closeTicket.execute(opened.id);

      expect(view).toMatchObject({
        id: 't-1',
        status: 'fechado',
        closedAt: '2026-01-10T11:00:00.000Z',
        slaBreached: false,
      });
      expect((await repository.findById(opened.id))?.status).toBe('fechado');
      expect(events.published.map((e) => e.type)).toEqual(['TicketClosed']);
    });

    it('fechar de novo devolve o mesmo chamado sem publicar', async () => {
      const opened = await open('VPN', 'alta');
      clock.set(new Date('2026-01-10T11:00:00Z'));
      const first = await closeTicket.execute(opened.id);
      events.published.length = 0;
      clock.set(new Date('2026-01-10T12:00:00Z'));

      expect(await closeTicket.execute(opened.id)).toEqual(first);
      expect(events.published).toEqual([]);
    });

    it('falha com TicketNotFoundError para id desconhecido', async () => {
      await expect(closeTicket.execute('nao-existe')).rejects.toThrow(TicketNotFoundError);
    });

    it('depois de fechado, mudar prioridade falha sem persistir nem publicar', async () => {
      const opened = await open('VPN', 'baixa');
      await closeTicket.execute(opened.id);
      events.published.length = 0;

      await expect(
        changePriority.execute({ ticketId: opened.id, priority: 'critica' }),
      ).rejects.toThrow(TicketClosedError);
      expect((await repository.findById(opened.id))?.priority.code).toBe('baixa');
      expect(events.published).toEqual([]);
    });
  });

  describe('slaBreached nas visões', () => {
    it('GetTicket calcula slaBreached com o relógio', async () => {
      const opened = await open('Servidor', 'critica');
      expect(opened.slaBreached).toBe(false);

      clock.set(new Date('2026-01-10T13:00:00Z'));
      expect((await getTicket.execute(opened.id)).slaBreached).toBe(false);

      clock.set(new Date('2026-01-10T13:01:00Z'));
      expect((await getTicket.execute(opened.id)).slaBreached).toBe(true);
    });

    it('fechado dentro do prazo não estoura depois', async () => {
      const opened = await open('Servidor', 'critica');
      clock.set(new Date('2026-01-10T12:00:00Z'));
      await closeTicket.execute(opened.id);

      clock.set(new Date('2026-01-11T09:00:00Z'));
      expect((await getTicket.execute(opened.id)).slaBreached).toBe(false);
    });
  });

  describe('ListSlaBreachedTickets', () => {
    it('lista só abertos vencidos, do mais atrasado ao menos atrasado', async () => {
      await open('Impressora do RH', 'alta'); // vence 17:00
      await open('Sistema de ponto', 'critica'); // vence 13:00
      await open('Troca de mouse', 'media'); // vence amanhã
      const closed = await open('Wi-Fi', 'critica'); // vence 13:00, mas fechado
      await closeTicket.execute(closed.id);
      clock.set(new Date('2026-01-10T18:00:00Z'));

      const items = await listSlaBreached.execute();

      expect(items.map((t) => [t.title, t.slaBreached])).toEqual([
        ['Sistema de ponto', true],
        ['Impressora do RH', true],
      ]);
    });

    it('não lista chamado no instante exato do prazo', async () => {
      await open('Sistema de ponto', 'critica');
      clock.set(new Date('2026-01-10T13:00:00Z'));
      expect(await listSlaBreached.execute()).toEqual([]);
    });
  });
});
