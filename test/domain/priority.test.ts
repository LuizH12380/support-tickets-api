import { describe, expect, it } from 'vitest';
import { Priority } from '../../src/domain/priority.js';
import { DomainValidationError } from '../../src/domain/errors.js';

describe('Priority', () => {
  it.each([
    ['baixa', 'baixa'],
    ['media', 'media'],
    ['média', 'media'],
    ['alta', 'alta'],
    ['critica', 'critica'],
    ['crítica', 'critica'],
    ['  ALTA ', 'alta'],
    ['Crítica', 'critica'],
  ])('interpreta "%s" como %s', (raw, code) => {
    expect(Priority.parse(raw).code).toBe(code);
  });

  it.each(['', 'urgente', 'urgentíssima', 'normal'])('rejeita "%s"', (raw) => {
    expect(() => Priority.parse(raw)).toThrow(DomainValidationError);
  });

  it('compara por valor', () => {
    expect(Priority.parse('média').equals(Priority.parse('media'))).toBe(true);
    expect(Priority.parse('alta').equals(Priority.parse('baixa'))).toBe(false);
  });
});
