import type { TicketRepository } from '../../application/ports.js';
import { Ticket, type TicketSnapshot } from '../../domain/ticket.js';

/** Adaptador em memória: guarda snapshots, como faria um banco. */
export class InMemoryTicketRepository implements TicketRepository {
  private readonly rows = new Map<string, TicketSnapshot>();

  async save(ticket: Ticket): Promise<void> {
    this.rows.set(ticket.id, ticket.toSnapshot());
  }

  async findById(id: string): Promise<Ticket | null> {
    const row = this.rows.get(id);
    return row ? Ticket.restore(row) : null;
  }

  async findOpenDueBefore(instant: Date): Promise<Ticket[]> {
    const limit = instant.getTime();
    return [...this.rows.values()]
      .filter((row) => row.status === 'aberto' && Date.parse(row.slaDueAt) < limit)
      .sort((a, b) => Date.parse(a.slaDueAt) - Date.parse(b.slaDueAt))
      .map((row) => Ticket.restore(row));
  }

  async count(): Promise<number> {
    return this.rows.size;
  }
}
