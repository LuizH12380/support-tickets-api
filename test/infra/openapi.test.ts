import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../../src/infra/http/app.js';

describe('documentação OpenAPI', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /docs/json devolve um documento OpenAPI 3 com todas as rotas', async () => {
    const res = await app.inject({ method: 'GET', url: '/docs/json' });

    expect(res.statusCode).toBe(200);
    const doc = res.json();
    expect(doc.openapi).toMatch(/^3\./);
    expect(doc.info.title).toBe('support-tickets-api');
    expect(Object.keys(doc.paths).sort()).toEqual([
      '/health',
      '/tickets',
      '/tickets/sla-breached',
      '/tickets/{id}',
      '/tickets/{id}/close',
      '/tickets/{id}/priority',
    ]);
    expect(Object.keys(doc.paths['/tickets/{id}/priority'].patch.responses).sort()).toEqual([
      '200',
      '400',
      '404',
      '409',
    ]);
    expect(Object.keys(doc.paths['/tickets/{id}/close'].post.responses).sort()).toEqual([
      '200',
      '404',
    ]);
  });

  it('documenta o histórico de prioridade na resposta de GET /tickets/{id}', async () => {
    const doc = (await app.inject({ method: 'GET', url: '/docs/json' })).json();
    const ticket = doc.paths['/tickets/{id}'].get.responses['200'].content['application/json'].schema;
    expect(ticket.properties.priorityHistory.type).toBe('array');
  });

  it('documenta closedAt, slaBreached e o status fechado no chamado', async () => {
    const doc = (await app.inject({ method: 'GET', url: '/docs/json' })).json();
    const ticket = doc.paths['/tickets/{id}'].get.responses['200'].content['application/json'].schema;
    expect(ticket.required).toEqual(expect.arrayContaining(['closedAt', 'slaBreached']));
    expect(ticket.properties.slaBreached.type).toBe('boolean');
    expect(ticket.properties.status.enum).toEqual(['aberto', 'fechado']);
  });

  it('documenta a listagem de SLA estourado como { items: [...] }', async () => {
    const doc = (await app.inject({ method: 'GET', url: '/docs/json' })).json();
    const list =
      doc.paths['/tickets/sla-breached'].get.responses['200'].content['application/json'].schema;
    expect(list.properties.items.type).toBe('array');
  });

  it('não lista as rotas da própria documentação', async () => {
    const doc = (await app.inject({ method: 'GET', url: '/docs/json' })).json();
    expect(Object.keys(doc.paths).some((path) => path.startsWith('/docs'))).toBe(false);
  });

  it('GET /docs serve a interface Swagger UI', async () => {
    const res = await app.inject({ method: 'GET', url: '/docs/' });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
    expect(res.body).toContain('swagger');
  });
});
