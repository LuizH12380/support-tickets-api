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
  let clock: FixedClock;

  beforeEach(async () => {
    repository = new InMemoryTicketRepository();
    clock = new FixedClock(new Date('2026-01-10T09:00:00Z'));
    app = buildApp({ clock, repository });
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

  it('POST /tickets devolve priorityHistory vazio', async () => {
    const res = await app.inject({ method: 'POST', url: '/tickets', payload: validBody });
    expect(res.json().priorityHistory).toEqual([]);
  });

  describe('PATCH /tickets/:id/priority', () => {
    async function openLow(): Promise<string> {
      const res = await app.inject({
        method: 'POST',
        url: '/tickets',
        payload: { ...validBody, priority: 'baixa' },
      });
      return res.json().id;
    }

    it('responde 200 com prioridade, prazo e histórico atualizados', async () => {
      const id = await openLow();
      clock.set(new Date('2026-01-10T10:30:00Z'));

      const res = await app.inject({
        method: 'PATCH',
        url: `/tickets/${id}/priority`,
        payload: { priority: 'crítica', reason: 'Diretoria parada' },
      });

      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({
        id,
        priority: 'critica',
        openedAt: '2026-01-10T09:00:00.000Z',
        slaDueAt: '2026-01-10T13:00:00.000Z',
        priorityHistory: [
          {
            from: 'baixa',
            to: 'critica',
            reason: 'Diretoria parada',
            changedAt: '2026-01-10T10:30:00.000Z',
            previousSlaDueAt: '2026-01-13T09:00:00.000Z',
            slaDueAt: '2026-01-10T13:00:00.000Z',
          },
        ],
      });
    });

    it('GET /tickets/:id passa a mostrar o histórico', async () => {
      const id = await openLow();
      const patched = await app.inject({
        method: 'PATCH',
        url: `/tickets/${id}/priority`,
        payload: { priority: 'alta' },
      });
      const res = await app.inject({ method: 'GET', url: `/tickets/${id}` });

      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual(patched.json());
      expect(res.json().priorityHistory).toHaveLength(1);
      expect(res.json().priorityHistory[0].reason).toBeNull();
    });

    it('responde 404 para chamado inexistente', async () => {
      const res = await app.inject({
        method: 'PATCH',
        url: '/tickets/nao-existe/priority',
        payload: { priority: 'alta' },
      });
      expect(res.statusCode).toBe(404);
      expect(res.json()).toMatchObject({ error: 'not_found' });
    });

    it.each([
      ['sem prioridade', {}],
      ['prioridade não-string', { priority: 3 }],
      ['prioridade desconhecida', { priority: 'urgentíssima' }],
      ['motivo vazio', { priority: 'alta', reason: '' }],
      ['motivo só com espaços', { priority: 'alta', reason: '   ' }],
      ['motivo longo demais', { priority: 'alta', reason: 'x'.repeat(501) }],
      ['campo desconhecido', { priority: 'alta', status: 'fechado' }],
    ])('responde 400 quando %s, sem alterar o chamado', async (_name, payload) => {
      const id = await openLow();
      const res = await app.inject({ method: 'PATCH', url: `/tickets/${id}/priority`, payload });

      expect(res.statusCode).toBe(400);
      expect(res.json()).toMatchObject({ error: 'validation_error' });
      const stored = (await app.inject({ method: 'GET', url: `/tickets/${id}` })).json();
      expect(stored.priority).toBe('baixa');
      expect(stored.priorityHistory).toEqual([]);
    });
  });

  it('GET /health responde ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });
});
