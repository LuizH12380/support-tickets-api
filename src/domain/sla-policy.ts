import type { Priority, PriorityCode } from './priority.js';

/** Política que define o prazo de resolução de um chamado. */
export interface SlaPolicy {
  dueAt(priority: Priority, openedAt: Date): Date;
}

export type SlaHoursTable = Readonly<Record<PriorityCode, number>>;

export const DEFAULT_SLA_HOURS: SlaHoursTable = {
  critica: 4,
  alta: 8,
  media: 24,
  baixa: 72,
};

const MS_PER_HOUR = 60 * 60 * 1000;

/** Prazo em horas corridas a partir da abertura, conforme a prioridade. */
export class HoursSlaPolicy implements SlaPolicy {
  constructor(private readonly hours: SlaHoursTable = DEFAULT_SLA_HOURS) {}

  dueAt(priority: Priority, openedAt: Date): Date {
    return new Date(openedAt.getTime() + this.hours[priority.code] * MS_PER_HOUR);
  }
}

export const defaultSlaPolicy: SlaPolicy = new HoursSlaPolicy();
