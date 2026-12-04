/** Erro base do domínio. */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** Uma invariante do domínio foi violada pela entrada recebida. */
export class DomainValidationError extends DomainError {}
