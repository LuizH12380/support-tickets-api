import { DomainValidationError } from './errors.js';

export const PRIORITY_CODES = ['baixa', 'media', 'alta', 'critica'] as const;
export type PriorityCode = (typeof PRIORITY_CODES)[number];

function isPriorityCode(value: string): value is PriorityCode {
  return (PRIORITY_CODES as readonly string[]).includes(value);
}

/** Value object: grau de urgência de um chamado. Imutável e comparado por valor. */
export class Priority {
  private constructor(readonly code: PriorityCode) {}

  /** Aceita os códigos com ou sem acento, em qualquer caixa ("Crítica" -> "critica"). */
  static parse(raw: string): Priority {
    const normalized = raw
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '');
    if (!isPriorityCode(normalized)) {
      throw new DomainValidationError(
        `prioridade inválida: "${raw}" (use ${PRIORITY_CODES.join(', ')})`,
      );
    }
    return new Priority(normalized);
  }

  equals(other: Priority): boolean {
    return this.code === other.code;
  }

  toString(): string {
    return this.code;
  }
}
