import Fastify, { type FastifyError, type FastifyInstance } from 'fastify';
import { ChangeTicketPriority } from '../../application/change-ticket-priority.js';
import { GetTicket, TicketNotFoundError } from '../../application/get-ticket.js';
import { OpenTicket, type OpenTicketInput } from '../../application/open-ticket.js';
import type {
  Clock,
  DomainEventPublisher,
  IdGenerator,
  TicketRepository,
} from '../../application/ports.js';
import { DomainValidationError } from '../../domain/errors.js';
import { defaultSlaPolicy, type SlaPolicy } from '../../domain/sla-policy.js';
import {
  DESCRIPTION_MAX_LENGTH,
  REASON_MAX_LENGTH,
  TITLE_MAX_LENGTH,
} from '../../domain/ticket.js';
import { SystemClock } from '../clock.js';
import { InMemoryEventPublisher } from '../events/in-memory-event-publisher.js';
import { RandomUuidGenerator } from '../id-generator.js';
import { InMemoryTicketRepository } from '../persistence/in-memory-ticket-repository.js';

export interface AppDeps {
  repository: TicketRepository;
  events: DomainEventPublisher;
  clock: Clock;
  ids: IdGenerator;
  slaPolicy: SlaPolicy;
  logger: boolean;
}

const openTicketSchema = {
  body: {
    type: 'object',
    required: ['title', 'description', 'priority'],
    additionalProperties: false,
    properties: {
      title: { type: 'string', minLength: 1, maxLength: TITLE_MAX_LENGTH },
      description: { type: 'string', minLength: 1, maxLength: DESCRIPTION_MAX_LENGTH },
      // Valores aceitos são validados pelo value object Priority (com ou sem acento).
      priority: { type: 'string', minLength: 1, maxLength: 20 },
    },
  },
} as const;

const ticketIdSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: { id: { type: 'string', minLength: 1, maxLength: 64 } },
  },
} as const;

const changePrioritySchema = {
  ...ticketIdSchema,
  body: {
    type: 'object',
    required: ['priority'],
    additionalProperties: false,
    properties: {
      priority: { type: 'string', minLength: 1, maxLength: 20 },
      // Em branco após trim é rejeitado pelo domínio.
      reason: { type: 'string', minLength: 1, maxLength: REASON_MAX_LENGTH },
    },
  },
} as const;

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

  const openTicket = new OpenTicket(deps);
  const getTicket = new GetTicket(deps);
  const changeTicketPriority = new ChangeTicketPriority(deps);

  app.setErrorHandler((error: FastifyError, request, reply) => {
    if (error.validation || error instanceof DomainValidationError) {
      return reply.status(400).send({ error: 'validation_error', message: error.message });
    }
    if (error instanceof TicketNotFoundError) {
      return reply.status(404).send({ error: 'not_found', message: error.message });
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

  app.get('/health', async () => ({ status: 'ok' }));

  app.post<{ Body: OpenTicketInput }>(
    '/tickets',
    { schema: openTicketSchema },
    async (request, reply) => {
      const ticket = await openTicket.execute(request.body);
      return reply.status(201).header('location', `/tickets/${ticket.id}`).send(ticket);
    },
  );

  app.get<{ Params: { id: string } }>(
    '/tickets/:id',
    { schema: ticketIdSchema },
    async (request) => getTicket.execute(request.params.id),
  );

  app.patch<{ Params: { id: string }; Body: ChangePriorityBody }>(
    '/tickets/:id/priority',
    { schema: changePrioritySchema },
    async (request) =>
      changeTicketPriority.execute({ ticketId: request.params.id, ...request.body }),
  );

  return app;
}
