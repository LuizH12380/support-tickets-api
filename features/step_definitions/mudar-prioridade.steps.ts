import assert from 'node:assert/strict';
import { Given, Then, When, type DataTable } from '@cucumber/cucumber';
import type { SupportWorld } from '../support/world.js';

async function changePriority(
  world: SupportWorld,
  ticketId: string,
  priority: string,
  reason?: string,
): Promise<void> {
  world.lastResponse = await world.app.inject({
    method: 'PATCH',
    url: `/tickets/${ticketId}/priority`,
    payload: reason === undefined ? { priority } : { priority, reason },
  });
}

function currentTicketId(world: SupportWorld): string {
  assert.ok(world.lastTicketId, 'nenhum chamado foi aberto antes');
  return world.lastTicketId;
}

function responseBody(world: SupportWorld): Record<string, unknown> {
  assert.ok(world.lastResponse, 'nenhuma requisição foi feita');
  return world.lastResponse.json<Record<string, unknown>>();
}

Given(
  'que eu mudei a prioridade desse chamado para {string}',
  async function (this: SupportWorld, priority: string) {
    await changePriority(this, currentTicketId(this), priority);
    assert.equal(this.lastResponse?.statusCode, 200);
  },
);

Given(
  'que eu mudei a prioridade desse chamado para {string} com o motivo {string}',
  async function (this: SupportWorld, priority: string, reason: string) {
    await changePriority(this, currentTicketId(this), priority, reason);
    assert.equal(this.lastResponse?.statusCode, 200);
  },
);

When(
  'eu mudo a prioridade desse chamado para {string}',
  async function (this: SupportWorld, priority: string) {
    await changePriority(this, currentTicketId(this), priority);
  },
);

When(
  'eu mudo a prioridade desse chamado para {string} com o motivo {string}',
  async function (this: SupportWorld, priority: string, reason: string) {
    await changePriority(this, currentTicketId(this), priority, reason);
  },
);

When(
  'eu mudo a prioridade do chamado {string} para {string}',
  async function (this: SupportWorld, ticketId: string, priority: string) {
    await changePriority(this, ticketId, priority);
  },
);

Then('a prioridade do chamado passa a ser {string}', function (this: SupportWorld, code: string) {
  assert.equal(this.lastResponse?.statusCode, 200);
  assert.equal(responseBody(this).priority, code);
});

Then('o histórico de prioridade do chamado é:', function (this: SupportWorld, table: DataTable) {
  assert.equal(this.lastResponse?.statusCode, 200);
  const expected = table.hashes().map((row) => ({
    from: row['de'],
    to: row['para'],
    reason: row['motivo'] === '' ? null : row['motivo'],
    changedAt: new Date(row['em']!).toISOString(),
    previousSlaDueAt: new Date(row['prazo anterior']!).toISOString(),
    slaDueAt: new Date(row['novo prazo']!).toISOString(),
  }));
  assert.deepEqual(responseBody(this).priorityHistory, expected);
});

Then('o histórico de prioridade do chamado está vazio', function (this: SupportWorld) {
  assert.deepEqual(responseBody(this).priorityHistory, []);
});

Then('o evento {string} não foi publicado', function (this: SupportWorld, eventType: string) {
  const types = this.events.published.map((event) => event.type);
  assert.ok(!types.includes(eventType), `eventos publicados: ${types.join(', ')}`);
});

Then('a mudança é rejeitada por dados inválidos', function (this: SupportWorld) {
  assert.equal(this.lastResponse?.statusCode, 400);
  assert.equal(responseBody(this).error, 'validation_error');
});

Then(
  'a prioridade registrada do chamado continua {string}',
  async function (this: SupportWorld, code: string) {
    const ticket = await this.repository.findById(currentTicketId(this));
    assert.ok(ticket, 'chamado não encontrado no repositório');
    assert.equal(ticket.priority.code, code);
    assert.equal(ticket.toSnapshot().priorityHistory.length, 0);
  },
);
