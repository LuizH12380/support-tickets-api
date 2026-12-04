import { describe, expect, it } from 'vitest';
import { InMemoryTicketRepository } from '../../src/infra/persistence/in-memory-ticket-repository.js';
import { Ticket } from '../../src/domain/ticket.js';
import { Priority } from '../../src/domain/priority.js';
import { defaultSlaPolicy } from '../../src/domain/sla-policy.js';

function ticket(id: string) {
  return Ticket.open({
    id,
    title: 'Teclado sem resposta',
    description: 'Algumas teclas não funcionam',
    priority: Priority.parse('baixa'),
    openedAt: new Date('2026-01-10T09:00:00Z'),
    slaPolicy: defaultSlaPolicy,
  });
}

describe('InMemoryTicketRepository', () => {
  it('guarda e recupera por id', async () => {
    const repo = new InMemoryTicketRepository();
    await repo.save(ticket('a'));
    const found = await repo.findById('a');
    expect(found?.toSnapshot()).toEqual(ticket('a').toSnapshot());
    expect(await repo.count()).toBe(1);
  });

  it('retorna null para id desconhecido', async () => {
    expect(await new InMemoryTicketRepository().findById('x')).toBeNull();
  });

  it('devolve cópias independentes (sem vazar referência interna)', async () => {
    const repo = new InMemoryTicketRepository();
    await repo.save(ticket('a'));
    const first = await repo.findById('a');
    const second = await repo.findById('a');
    expect(first).not.toBe(second);
  });
});
