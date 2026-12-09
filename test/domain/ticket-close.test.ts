import { describe, expect, it } from 'vitest';
import { Ticket, type TicketSnapshot } from '../../src/domain/ticket.js';
import { Priority } from '../../src/domain/priority.js';
import { defaultSlaPolicy } from '../../src/domain/sla-policy.js';
import { TicketClosedError } from '../../src/domain/errors.js';

const openedAt = new Date('2026-01-10T09:00:00Z');

function openWith(priority: string): Ticket {
  const ticket = Ticket.open({
    id: 'ticket-1',
    title: 'Servidor de arquivos fora',
    description: 'Ninguém acessa a pasta',
    priority: Priority.parse(priority),
    openedAt,
    slaPolicy: defaultSlaPolicy,
  });
  ticket.pullEvents();
  return ticket;
}

describe('Ticket.close', () => {
  it('chamado recém-aberto está aberto e sem closedAt', () => {
    const ticket = openWith('alta');
    expect(ticket.status).toBe('aberto');
    expect(ticket.closedAt).toBeNull();
    expect(ticket.toSnapshot().closedAt).toBeNull();
  });

  it('muda o status para fechado e registra closedAt', () => {
    const ticket = openWith('alta');
    ticket.close({ closedAt: new Date('2026-01-10T11:00:00Z') });

    expect(ticket.status).toBe('fechado');
    expect(ticket.closedAt?.toISOString()).toBe('2026-01-10T11:00:00.000Z');
    expect(ticket.toSnapshot()).toMatchObject({
      status: 'fechado',
      closedAt: '2026-01-10T11:00:00.000Z',
    });
  });

  it('registra o evento TicketClosed com a situação do SLA', () => {
    const ticket = openWith('critica');
    ticket.close({ closedAt: new Date('2026-01-10T14:00:00Z') });

    expect(ticket.pullEvents()).toEqual([
      {
        type: 'TicketClosed',
        ticketId: 'ticket-1',
        closedAt: new Date('2026-01-10T14:00:00Z'),
        slaDueAt: new Date('2026-01-10T13:00:00Z'),
        slaBreached: true,
        occurredAt: new Date('2026-01-10T14:00:00Z'),
      },
    ]);
  });

  it('fechar de novo é no-op: mantém closedAt e não gera evento', () => {
    const ticket = openWith('alta');
    ticket.close({ closedAt: new Date('2026-01-10T11:00:00Z') });
    ticket.pullEvents();
    const before = ticket.toSnapshot();

    ticket.close({ closedAt: new Date('2026-01-10T12:00:00Z') });

    expect(ticket.toSnapshot()).toEqual(before);
    expect(ticket.pullEvents()).toEqual([]);
  });

  it.each(['critica', 'baixa'])(
    'chamado fechado recusa mudança para %s sem alterar nada',
    (priority) => {
      const ticket = openWith('baixa');
      ticket.close({ closedAt: new Date('2026-01-10T11:00:00Z') });
      ticket.pullEvents();
      const before = ticket.toSnapshot();

      expect(() =>
        ticket.changePriority({
          priority: Priority.parse(priority),
          changedAt: new Date('2026-01-10T12:00:00Z'),
          slaPolicy: defaultSlaPolicy,
        }),
      ).toThrow(TicketClosedError);
      expect(ticket.toSnapshot()).toEqual(before);
      expect(ticket.pullEvents()).toEqual([]);
    },
  );
});

describe('Ticket.isSlaBreached', () => {
  // crítica aberta às 09:00 vence às 13:00
  it.each([
    ['antes do prazo', '2026-01-10T12:59:00Z', false],
    ['no instante exato do prazo', '2026-01-10T13:00:00Z', false],
    ['1 ms depois do prazo', '2026-01-10T13:00:00.001Z', true],
    ['bem depois do prazo', '2026-01-11T09:00:00Z', true],
  ])('chamado aberto %s: %s', (_name, now, expected) => {
    expect(openWith('critica').isSlaBreached(new Date(now))).toBe(expected);
  });

  it('chamado fechado dentro do prazo continua no prazo depois', () => {
    const ticket = openWith('critica');
    ticket.close({ closedAt: new Date('2026-01-10T12:00:00Z') });
    expect(ticket.isSlaBreached(new Date('2026-01-11T09:00:00Z'))).toBe(false);
  });

  it('chamado fechado depois do prazo fica estourado', () => {
    const ticket = openWith('critica');
    ticket.close({ closedAt: new Date('2026-01-10T14:00:00Z') });
    expect(ticket.isSlaBreached(new Date('2026-01-10T14:00:00Z'))).toBe(true);
  });
});

describe('snapshot com fechamento', () => {
  it('reconstrói chamado fechado sem gerar eventos', () => {
    const ticket = openWith('alta');
    ticket.close({ closedAt: new Date('2026-01-10T11:00:00Z') });
    ticket.pullEvents();

    const restored = Ticket.restore(ticket.toSnapshot());
    expect(restored.toSnapshot()).toEqual(ticket.toSnapshot());
    expect(restored.status).toBe('fechado');
    expect(restored.pullEvents()).toEqual([]);
  });

  it('lê snapshot gravado antes do fechamento existir como aberto e closedAt null', () => {
    const legacy = { ...openWith('alta').toSnapshot() } as Partial<TicketSnapshot>;
    delete legacy.closedAt;

    const restored = Ticket.restore(legacy as TicketSnapshot);
    expect(restored.closedAt).toBeNull();
    expect(restored.toSnapshot().closedAt).toBeNull();
  });
});
