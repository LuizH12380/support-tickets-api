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

  it('findOpenDueBefore devolve abertos com prazo anterior ao instante, por prazo crescente', async () => {
    const repo = new InMemoryTicketRepository();
    const at = (iso: string) => new Date(iso);
    const make = (id: string, priority: string) =>
      Ticket.open({
        id,
        title: id,
        description: 'x',
        priority: Priority.parse(priority),
        openedAt: at('2026-01-10T09:00:00Z'),
        slaPolicy: defaultSlaPolicy,
      });
    const closed = make('fechado', 'critica');
    closed.close({ closedAt: at('2026-01-10T10:00:00Z') });
    await repo.save(make('alta', 'alta')); // 17:00
    await repo.save(make('critica', 'critica')); // 13:00
    await repo.save(make('media', 'media')); // amanhã 09:00
    await repo.save(closed);

    const found = await repo.findOpenDueBefore(at('2026-01-10T18:00:00Z'));
    expect(found.map((t) => t.id)).toEqual(['critica', 'alta']);
    expect(await repo.findOpenDueBefore(at('2026-01-10T13:00:00Z'))).toEqual([]);
  });

  it('devolve cópias independentes (sem vazar referência interna)', async () => {
    const repo = new InMemoryTicketRepository();
    await repo.save(ticket('a'));
    const first = await repo.findById('a');
    const second = await repo.findById('a');
    expect(first).not.toBe(second);
  });
});
