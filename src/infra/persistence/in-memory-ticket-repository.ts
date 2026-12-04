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

  async count(): Promise<number> {
    return this.rows.size;
  }
}
