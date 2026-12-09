import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify, { type FastifyError, type FastifyInstance } from 'fastify';
import { ChangeTicketPriority } from '../../application/change-ticket-priority.js';
import { CloseTicket } from '../../application/close-ticket.js';
import { GetTicket, TicketNotFoundError } from '../../application/get-ticket.js';
import { ListSlaBreachedTickets } from '../../application/list-sla-breached-tickets.js';
import { OpenTicket, type OpenTicketInput } from '../../application/open-ticket.js';
import type {
  Clock,
  DomainEventPublisher,
  IdGenerator,
  TicketRepository,
} from '../../application/ports.js';
import { DomainValidationError, TicketClosedError } from '../../domain/errors.js';
import { defaultSlaPolicy, type SlaPolicy } from '../../domain/sla-policy.js';
import { SystemClock } from '../clock.js';
import { InMemoryEventPublisher } from '../events/in-memory-event-publisher.js';
import { RandomUuidGenerator } from '../id-generator.js';
import { InMemoryTicketRepository } from '../persistence/in-memory-ticket-repository.js';
import {
  changePrioritySchema,
  closeTicketSchema,
  getTicketSchema,
  healthSchema,
  listSlaBreachedSchema,
  openTicketSchema,
} from './schemas.js';

export interface AppDeps {
  repository: TicketRepository;
  events: DomainEventPublisher;
  clock: Clock;
  ids: IdGenerator;
  slaPolicy: SlaPolicy;
  logger: boolean;
}

interface ChangePriorityBody {
  priority: string;
  reason?: string;
}

/** Composition root HTTP: liga Fastify aos casos de uso. Dependências são injetáveis. */
export function buildApp(overrides: Partial<AppDeps> = {}): FastifyInstance {
  const deps: AppDeps = {
    repository: new InMemoryTicketRepository(),
    events: new InMemoryEventPublisher(),
    clock: new SystemClock(),
    ids: new RandomUuidGenerator(),
    slaPolicy: defaultSlaPolicy,
    logger: false,
    ...overrides,
  };

  const app = Fastify({
    logger: deps.logger,
    ajv: { customOptions: { coerceTypes: false, removeAdditional: false } },
  });

  // Documentação OpenAPI gerada a partir dos schemas das rotas (registrada antes delas).
  app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'support-tickets-api',
        description:
          'API fictícia de chamados de suporte (contexto Atendimento): prioridade, prazo de SLA, histórico, fechamento e SLA estourado.',
        version: '0.3.0',
      },
      tags: [
        {
          name: 'chamados',
          description: 'Abertura, consulta, mudança de prioridade, fechamento e SLA estourado',
        },
        { name: 'operação', description: 'Saúde do serviço' },
      ],
    },
  });
  app.register(swaggerUi, { routePrefix: '/docs' });

  const openTicket = new OpenTicket(deps);
  const getTicket = new GetTicket(deps);
  const changeTicketPriority = new ChangeTicketPriority(deps);
  const closeTicket = new CloseTicket(deps);
  const listSlaBreached = new ListSlaBreachedTickets(deps);

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error.validation || error instanceof DomainValidationError) {
      return reply.status(400).send({ error: 'validation_error', message: error.message });
    }
    if (error instanceof TicketNotFoundError) {
      return reply.status(404).send({ error: 'not_found', message: error.message });
    }
    if (error instanceof TicketClosedError) {
      return reply.status(409).send({ error: 'ticket_closed', message: error.message });
    }
    if (error.statusCode && error.statusCode >= 400 && error.statusCode < 500) {
      // Ex.: JSON malformado, content-type não suportado.
      return reply.status(error.statusCode).send({
        error: error.statusCode === 400 ? 'validation_error' : 'bad_request',
        message: error.message,
      });
    }
    request.log.error(error);
    return reply.status(500).send({ error: 'internal_error', message: 'erro interno' });
  });

  // Rotas num plugin registrado depois do swagger, para que o hook onRoute as documente.
  app.register(async (api) => {
    api.get('/health', { schema: healthSchema }, async () => ({ status: 'ok' }));

    api.post<{ Body: OpenTicketInput }>(
      '/tickets',
      { schema: openTicketSchema },
      async (request, reply) => {
        const ticket = await openTicket.execute(request.body);
        return reply.status(201).header('location', `/tickets/${ticket.id}`).send(ticket);
      },
    );

    // Rota estática: o Fastify a prioriza sobre /tickets/:id.
    api.get('/tickets/sla-breached', { schema: listSlaBreachedSchema }, async () => ({
      items: await listSlaBreached.execute(),
    }));

    api.get<{ Params: { id: string } }>(
      '/tickets/:id',
      { schema: getTicketSchema },
      async (request) => getTicket.execute(request.params.id),
    );

    api.patch<{ Params: { id: string }; Body: ChangePriorityBody }>(
      '/tickets/:id/priority',
      { schema: changePrioritySchema },
      async (request) =>
        changeTicketPriority.execute({ ticketId: request.params.id, ...request.body }),
    );

    api.post<{ Params: { id: string } }>(
      '/tickets/:id/close',
      { schema: closeTicketSchema },
      async (request) => closeTicket.execute(request.params.id),
    );
  });

  return app;
}
