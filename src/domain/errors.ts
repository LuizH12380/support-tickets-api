/** Erro base do domínio. */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Uma invariante do domínio foi violada pela entrada recebida. */
export class DomainValidationError extends DomainError {}

/** A operação não é permitida porque o chamado já está fechado. */
export class TicketClosedError extends DomainError {
  constructor(readonly ticketId: string) {
    super(`chamado fechado não aceita mudança de prioridade: ${ticketId}`);
  }
}
