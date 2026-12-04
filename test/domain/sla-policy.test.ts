import { describe, expect, it } from 'vitest';
import { Priority } from '../../src/domain/priority.js';
import { HoursSlaPolicy, defaultSlaPolicy } from '../../src/domain/sla-policy.js';

const openedAt = new Date('2026-01-10T09:00:00Z');

describe('SlaPolicy padrão', () => {
  it.each([
    ['critica', '2026-01-10T13:00:00.000Z'],
    ['alta', '2026-01-10T17:00:00.000Z'],
    ['media', '2026-01-11T09:00:00.000Z'],
    ['baixa', '2026-01-13T09:00:00.000Z'],
  ])('prioridade %s vence em %s', (code, expected) => {
    expect(defaultSlaPolicy.dueAt(Priority.parse(code), openedAt).toISOString()).toBe(expected);
  });

  it('não altera a data de abertura recebida', () => {
    const input = new Date(openedAt);
    defaultSlaPolicy.dueAt(Priority.parse('alta'), input);
    expect(input.toISOString()).toBe(openedAt.toISOString());
  });

  it('aceita uma tabela de horas personalizada', () => {
    const policy = new HoursSlaPolicy({ baixa: 1, media: 1, alta: 1, critica: 0.5 });
    expect(policy.dueAt(Priority.parse('critica'), openedAt).toISOString()).toBe(
      '2026-01-10T09:30:00.000Z',
    );
  });
});
