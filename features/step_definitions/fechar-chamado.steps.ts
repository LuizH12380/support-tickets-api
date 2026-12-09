import assert from 'node:assert/strict';
import { Given, Then, When, type DataTable } from '@cucumber/cucumber';
import type { SupportWorld } from '../support/world.js';

async function closeTicket(world: SupportWorld, ticketId: string): Promise<void> {
  world.lastResponse = await world.app.inject({ method: 'POST', url: `/tickets/${ticketId}/close` });
}

function currentTicketId(world: SupportWorld): string {
  assert.ok(world.lastTicketId, 'nenhum chamado foi aberto antes');
  return world.lastTicketId;
}

function responseBody(world: SupportWorld): Record<string, unknown> {
  assert.ok(world.lastResponse, 'nenhuma requisição foi feita');
  return world.lastResponse.json<Record<string, unknown>>();
}

Given('que eu fechei esse chamado', async function (this: SupportWorld) {
  await closeTicket(this, currentTicketId(this));
  assert.equal(this.lastResponse?.statusCode, 200);
});

When('eu fecho esse chamado', async function (this: SupportWorld) {
  await closeTicket(this, currentTicketId(this));
});

When('eu fecho o chamado {string}', async function (this: SupportWorld, ticketId: string) {
  await closeTicket(this, ticketId);
});

When('eu listo os chamados com SLA estourado', async function (this: SupportWorld) {
  this.lastResponse = await this.app.inject({ method: 'GET', url: '/tickets/sla-breached' });
});

Then('o chamado fica com status {string}', function (this: SupportWorld, status: string) {
  assert.equal(this.lastResponse?.statusCode, 200);
  assert.equal(responseBody(this).status, status);
});

Then('o chamado foi fechado em {string}', function (this: SupportWorld, isoInstant: string) {
  assert.equal(responseBody(this).closedAt, new Date(isoInstant).toISOString());
});

Then('o chamado não tem instante de fechamento', function (this: SupportWorld) {
  assert.equal(this.lastResponse?.statusCode, 200);
  assert.equal(responseBody(this).closedAt, null);
});

Then(
  'o evento {string} foi publicado {int} vez(es)',
  function (this: SupportWorld, eventType: string, times: number) {
    const count = this.events.published.filter((event) => event.type === eventType).length;
    assert.equal(count, times);
  },
);

Then('a mudança é recusada porque o chamado está fechado', function (this: SupportWorld) {
  assert.equal(this.lastResponse?.statusCode, 409);
  assert.equal(responseBody(this).error, 'ticket_closed');
});

Then('o SLA do chamado está no prazo', function (this: SupportWorld) {
  assert.equal(this.lastResponse?.statusCode, 200);
  assert.equal(responseBody(this).slaBreached, false);
});

Then('o SLA do chamado está estourado', function (this: SupportWorld) {
  assert.equal(this.lastResponse?.statusCode, 200);
  assert.equal(responseBody(this).slaBreached, true);
});

Then(
  'recebo, nesta ordem, os chamados com SLA estourado:',
  function (this: SupportWorld, table: DataTable) {
    assert.equal(this.lastResponse?.statusCode, 200);
    const items = responseBody(this).items as Record<string, unknown>[];
    assert.deepEqual(
      items.map((item) => ({
        title: item.title,
        priority: item.priority,
        slaDueAt: item.slaDueAt,
        status: item.status,
        slaBreached: item.slaBreached,
      })),
      table.hashes().map((row) => ({
        title: row['título'],
        priority: row['prioridade'],
        slaDueAt: new Date(row['prazo']!).toISOString(),
        status: 'aberto',
        slaBreached: true,
      })),
    );
  },
);

Then('nenhum chamado com SLA estourado é listado', function (this: SupportWorld) {
  assert.equal(this.lastResponse?.statusCode, 200);
  assert.deepEqual(responseBody(this).items, []);
});
