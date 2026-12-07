import { describe, expect, it } from 'vitest';
import { Ticket, type TicketSnapshot } from '../../src/domain/ticket.js';
import { Priority } from '../../src/domain/priority.js';
import { defaultSlaPolicy } from '../../src/domain/sla-policy.js';
import { DomainValidationError } from '../../src/domain/errors.js';

const openedAt = new Date('2026-01-10T09:00:00Z');

function openWith(priority: string): Ticket {
  const ticket = Ticket.open({
    id: 'ticket-1',
    title: 'Impressora do faturamento',
    description: 'Não imprime notas',
    priority: Priority.parse(priority),
    openedAt,
    slaPolicy: defaultSlaPolicy,
  });
  ticket.pullEvents();
  return ticket;
}

function change(ticket: Ticket, priority: string, at: string, reason?: string): void {
  ticket.changePriority({
    priority: Priority.parse(priority),
    changedAt: new Date(at),
    slaPolicy: defaultSlaPolicy,
    ...(reason === undefined ? {} : { reason }),
  });
}

describe('Ticket.changePriority', () => {
  it('troca a prioridade e recalcula o prazo a partir da abertura, não da mudança', () => {
    const ticket = openWith('baixa');
    change(ticket, 'crítica', '2026-01-10T10:30:00Z');

    expect(ticket.priority.code).toBe('critica');
    expect(ticket.slaDueAt.toISOString()).toBe('2026-01-10T13:00:00.000Z');
    expect(ticket.openedAt.toISOString()).toBe('2026-01-10T09:00:00.000Z');
  });

  it('aceita prazo recalculado que já ficou no passado', () => {
    const ticket = openWith('média');
    change(ticket, 'crítica', '2026-01-10T15:00:00Z');
    expect(ticket.slaDueAt.toISOString()).toBe('2026-01-10T13:00:00.000Z');
  });

  it('acrescenta entradas ao histórico em ordem cronológica', () => {
    const ticket = openWith('baixa');
    change(ticket, 'alta', '2026-01-10T10:00:00Z', '  Afeta o faturamento ');
    change(ticket, 'crítica', '2026-01-10T11:00:00Z');

    expect(ticket.toSnapshot().priorityHistory).toEqual([
      {
        from: 'baixa',
        to: 'alta',
        reason: 'Afeta o faturamento',
        changedAt: '2026-01-10T10:00:00.000Z',
        previousSlaDueAt: '2026-01-13T09:00:00.000Z',
        slaDueAt: '2026-01-10T17:00:00.000Z',
      },
      {
        from: 'alta',
        to: 'critica',
        reason: null,
        changedAt: '2026-01-10T11:00:00.000Z',
        previousSlaDueAt: '2026-01-10T17:00:00.000Z',
        slaDueAt: '2026-01-10T13:00:00.000Z',
      },
    ]);
  });

  it('registra o evento TicketPriorityChanged', () => {
    const ticket = openWith('baixa');
    change(ticket, 'crítica', '2026-01-10T10:30:00Z', 'Diretoria parada');

    expect(ticket.pullEvents()).toEqual([
      {
        type: 'TicketPriorityChanged',
        ticketId: 'ticket-1',
        from: 'baixa',
        to: 'critica',
        reason: 'Diretoria parada',
        previousSlaDueAt: new Date('2026-01-13T09:00:00Z'),
        slaDueAt: new Date('2026-01-10T13:00:00Z'),
        occurredAt: new Date('2026-01-10T10:30:00Z'),
      },
    ]);
  });

  it('é no-op quando a prioridade pedida é a atual', () => {
    const ticket = openWith('alta');
    const before = ticket.toSnapshot();
    change(ticket, 'alta', '2026-01-10T10:00:00Z', 'Sem mudança');

    expect(ticket.toSnapshot()).toEqual(before);
    expect(ticket.pullEvents()).toEqual([]);
  });

  it.each([
    ['motivo em branco', '   '],
    ['motivo longo demais', 'x'.repeat(501)],
  ])('rejeita %s sem alterar o chamado', (_name, reason) => {
    const ticket = openWith('baixa');
    const before = ticket.toSnapshot();

    expect(() => change(ticket, 'alta', '2026-01-10T10:00:00Z', reason)).toThrow(
      DomainValidationError,
    );
    expect(ticket.toSnapshot()).toEqual(before);
    expect(ticket.pullEvents()).toEqual([]);
  });

  it('aceita motivo no limite de 500 caracteres', () => {
    const ticket = openWith('baixa');
    change(ticket, 'alta', '2026-01-10T10:00:00Z', 'x'.repeat(500));
    expect(ticket.toSnapshot().priorityHistory[0]?.reason).toHaveLength(500);
  });
});

describe('snapshot com histórico de prioridade', () => {
  it('chamado recém-aberto tem histórico vazio', () => {
    expect(openWith('alta').toSnapshot().priorityHistory).toEqual([]);
  });

  it('reconstrói o histórico a partir do snapshot sem gerar eventos', () => {
    const ticket = openWith('baixa');
    change(ticket, 'alta', '2026-01-10T10:00:00Z', 'Afeta o faturamento');
    ticket.pullEvents();

    const restored = Ticket.restore(ticket.toSnapshot());
    expect(restored.toSnapshot()).toEqual(ticket.toSnapshot());
    expect(restored.pullEvents()).toEqual([]);
  });

  it('lê snapshot gravado antes do histórico existir como histórico vazio', () => {
    const legacy = { ...openWith('alta').toSnapshot() } as Partial<TicketSnapshot>;
    delete legacy.priorityHistory;

    const restored = Ticket.restore(legacy as TicketSnapshot);
    expect(restored.toSnapshot().priorityHistory).toEqual([]);
  });

  it('o snapshot é uma cópia: alterá-lo não muda o agregado', () => {
    const ticket = openWith('baixa');
    change(ticket, 'alta', '2026-01-10T10:00:00Z');
    ticket.toSnapshot().priorityHistory.pop();
    expect(ticket.toSnapshot().priorityHistory).toHaveLength(1);
  });
});
