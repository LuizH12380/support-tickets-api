import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';
import type { SupportWorld } from '../support/world.js';

async function openTicket(
  world: SupportWorld,
  title: string,
  description: string,
  priority: string,
): Promise<void> {
  world.lastResponse = await world.app.inject({
    method: 'POST',
    url: '/tickets',
    payload: { title, description, priority },
  });
  if (world.lastResponse.statusCode === 201) {
    world.lastTicketId = world.lastResponse.json<{ id: string }>().id;
  }
}

function body(world: SupportWorld): Record<string, unknown> {
  assert.ok(world.lastResponse, 'nenhuma requisição foi feita');
  return world.lastResponse.json<Record<string, unknown>>();
}

Given('que agora é {string}', function (this: SupportWorld, isoInstant: string) {
  this.clock.set(new Date(isoInstant));
});

Given(
  'que eu abri um chamado com título {string}, descrição {string} e prioridade {string}',
  async function (this: SupportWorld, title: string, description: string, priority: string) {
    await openTicket(this, title, description, priority);
    assert.equal(this.lastResponse?.statusCode, 201);
  },
);

When(
  'eu abro um chamado com título {string}, descrição {string} e prioridade {string}',
  async function (this: SupportWorld, title: string, description: string, priority: string) {
    await openTicket(this, title, description, priority);
  },
);

When('eu consulto esse chamado', async function (this: SupportWorld) {
  assert.ok(this.lastTicketId, 'nenhum chamado foi aberto antes');
  this.lastResponse = await this.app.inject({ method: 'GET', url: `/tickets/${this.lastTicketId}` });
});

When('eu consulto o chamado {string}', async function (this: SupportWorld, id: string) {
  this.lastResponse = await this.app.inject({ method: 'GET', url: `/tickets/${id}` });
});

Then('o chamado é aberto com status {string}', function (this: SupportWorld, status: string) {
  assert.equal(this.lastResponse?.statusCode, 201);
  const ticket = body(this);
  assert.equal(ticket.status, status);
  assert.equal(typeof ticket.id, 'string');
  assert.equal(ticket.openedAt, this.clock.now().toISOString());
});

Then('o prazo de SLA é {string}', function (this: SupportWorld, expected: string) {
  assert.equal(body(this).slaDueAt, new Date(expected).toISOString());
});

Then('o evento {string} foi publicado', function (this: SupportWorld, eventType: string) {
  const types = this.events.published.map((event) => event.type);
  assert.ok(types.includes(eventType), `eventos publicados: ${types.join(', ') || 'nenhum'}`);
});

Then(
  'recebo o chamado com título {string} e prioridade {string}',
  function (this: SupportWorld, title: string, priority: string) {
    assert.equal(this.lastResponse?.statusCode, 200);
    const ticket = body(this);
    assert.equal(ticket.id, this.lastTicketId);
    assert.equal(ticket.title, title);
    assert.equal(ticket.priority, priority);
    assert.equal(ticket.status, 'aberto');
  },
);

Then('a abertura é rejeitada por dados inválidos', function (this: SupportWorld) {
  assert.equal(this.lastResponse?.statusCode, 400);
  assert.equal(body(this).error, 'validation_error');
});

Then('nenhum chamado foi registrado', async function (this: SupportWorld) {
  assert.equal(await this.repository.count(), 0);
});

Then('o chamado não é encontrado', function (this: SupportWorld) {
  assert.equal(this.lastResponse?.statusCode, 404);
  assert.equal(body(this).error, 'not_found');
});
