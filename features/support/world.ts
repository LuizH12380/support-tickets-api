import { After, Before, setWorldConstructor, World } from '@cucumber/cucumber';
import type { FastifyInstance, LightMyRequestResponse } from 'fastify';
import { buildApp } from '../../src/infra/http/app.js';
import { FixedClock } from '../../src/infra/clock.js';
import { InMemoryTicketRepository } from '../../src/infra/persistence/in-memory-ticket-repository.js';
import { InMemoryEventPublisher } from '../../src/infra/events/in-memory-event-publisher.js';

export class SupportWorld extends World {
  clock = new FixedClock(new Date('2026-01-01T00:00:00Z'));
  repository = new InMemoryTicketRepository();
  events = new InMemoryEventPublisher();
  app!: FastifyInstance;
  lastResponse?: LightMyRequestResponse;
  lastTicketId?: string;
}

setWorldConstructor(SupportWorld);

Before(async function (this: SupportWorld) {
  this.app = buildApp({ clock: this.clock, repository: this.repository, events: this.events });
  await this.app.ready();
});

After(async function (this: SupportWorld) {
  await this.app.close();
});
