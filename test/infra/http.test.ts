import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/infra/http/app.js';
import { FixedClock } from '../../src/infra/clock.js';
import { InMemoryTicketRepository } from '../../src/infra/persistence/in-memory-ticket-repository.js';

const validBody = {
  title: 'Impressora não imprime',
  description: 'Fila travada desde cedo',
  priority: 'crítica',
};

describe('HTTP /tickets', () => {
  let app: FastifyInstance;
  let repository: InMemoryTicketRepository;

  beforeEach(async () => {
    repository = new InMemoryTicketRepository();
    app = buildApp({ clock: new FixedClock(new Date('2026-01-10T09:00:00Z')), repository });
    await app.ready();
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST /tickets responde 201 com id, status e slaDueAt', async () => {
    const res = await app.inject({ method: 'POST', url: '/tickets', payload: validBody });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(body).toMatchObject({
      title: 'Impressora não imprime',
      priority: 'critica',
      status: 'aberto',
      openedAt: '2026-01-10T09:00:00.000Z',
      slaDueAt: '2026-01-10T13:00:00.000Z',
    });
    expect(body.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.headers.location).toBe(`/tickets/${body.id}`);
  });

  it('GET /tickets/:id devolve o chamado aberto', async () => {
    const created = (await app.inject({ method: 'POST', url: '/tickets', payload: validBody })).json();
    const res = await app.inject({ method: 'GET', url: `/tickets/${created.id}` });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual(created);
  });

  it('GET /tickets/:id responde 404 para id inexistente', async () => {
    const res = await app.inject({ method: 'GET', url: '/tickets/nao-existe' });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toMatchObject({ error: 'not_found' });
  });

  it.each([
    ['sem título', { description: 'x', priority: 'alta' }],
    ['sem descrição', { title: 'x', priority: 'alta' }],
    ['sem prioridade', { title: 'x', description: 'x' }],
    ['título não-string', { ...validBody, title: 123 }],
    ['título vazio', { ...validBody, title: '' }],
    ['título só com espaços', { ...validBody, title: '   ' }],
    ['título longo demais', { ...validBody, title: 'x'.repeat(121) }],
    ['prioridade desconhecida', { ...validBody, priority: 'urgentíssima' }],
  ])('POST /tickets responde 400 quando %s', async (_name, payload) => {
    const res = await app.inject({ method: 'POST', url: '/tickets', payload });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ error: 'validation_error' });
    expect(typeof res.json().message).toBe('string');
    expect(await repository.count()).toBe(0);
  });

  it('POST /tickets responde 400 para JSON malformado', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/tickets',
      headers: { 'content-type': 'application/json' },
      payload: '{"title":',
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toMatchObject({ error: 'validation_error' });
  });

  it('GET /health responde ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });
});
