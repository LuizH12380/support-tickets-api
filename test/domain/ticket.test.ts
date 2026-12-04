import { describe, expect, it } from 'vitest';
import { Ticket } from '../../src/domain/ticket.js';
import { Priority } from '../../src/domain/priority.js';
import { defaultSlaPolicy } from '../../src/domain/sla-policy.js';
import { DomainValidationError } from '../../src/domain/errors.js';

const openedAt = new Date('2026-01-10T09:00:00Z');

function open(overrides: Partial<{ title: string; description: string; priority: string }> = {}) {
  return Ticket.open({
    id: 'ticket-1',
    title: overrides.title ?? 'Impressora não imprime',
    description: overrides.description ?? 'Fila travada desde cedo',
    priority: Priority.parse(overrides.priority ?? 'alta'),
    openedAt,
    slaPolicy: defaultSlaPolicy,
  });
}

describe('Ticket.open', () => {
  it('abre o chamado com status aberto e prazo de SLA pela prioridade', () => {
    const ticket = open();
    expect(ticket.id).toBe('ticket-1');
    expect(ticket.status).toBe('aberto');
    expect(ticket.priority.code).toBe('alta');
    expect(ticket.openedAt.toISOString()).toBe('2026-01-10T09:00:00.000Z');
    expect(ticket.slaDueAt.toISOString()).toBe('2026-01-10T17:00:00.000Z');
  });

  it('remove espaços nas pontas de título e descrição', () => {
    const ticket = open({ title: '  Sem rede  ', description: '\tCabo solto\n' });
    expect(ticket.title).toBe('Sem rede');
    expect(ticket.description).toBe('Cabo solto');
  });

  it.each([
    ['título vazio', { title: '   ' }],
    ['título longo demais', { title: 'x'.repeat(121) }],
    ['descrição vazia', { description: '' }],
    ['descrição longa demais', { description: 'x'.repeat(5001) }],
  ])('rejeita %s', (_name, overrides) => {
    expect(() => open(overrides)).toThrow(DomainValidationError);
  });

  it('aceita título no limite de 120 caracteres', () => {
    expect(open({ title: 'x'.repeat(120) }).title).toHaveLength(120);
  });

  it('registra o evento TicketOpened uma única vez', () => {
    const ticket = open({ priority: 'crítica' });
    const events = ticket.pullEvents();
    expect(events).toEqual([
      {
        type: 'TicketOpened',
        ticketId: 'ticket-1',
        priority: 'critica',
        slaDueAt: new Date('2026-01-10T13:00:00Z'),
        occurredAt: openedAt,
      },
    ]);
    expect(ticket.pullEvents()).toEqual([]);
  });

  it('gera um snapshot e se reconstrói a partir dele sem eventos', () => {
    const ticket = open();
    const restored = Ticket.restore(ticket.toSnapshot());
    expect(restored.toSnapshot()).toEqual(ticket.toSnapshot());
    expect(restored.pullEvents()).toEqual([]);
  });
});
