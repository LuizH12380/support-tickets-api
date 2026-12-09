import { PRIORITY_CODES } from '../../domain/priority.js';
import {
  DESCRIPTION_MAX_LENGTH,
  REASON_MAX_LENGTH,
  TICKET_STATUSES,
  TITLE_MAX_LENGTH,
} from '../../domain/ticket.js';

/**
 * JSON Schemas das rotas: validam a entrada (Fastify/Ajv), serializam a saída e geram o
 * documento OpenAPI servido em /docs. Invariantes de negócio continuam no domínio.
 */

const dateTime = { type: 'string', format: 'date-time' } as const;
const priorityCode = { type: 'string', enum: PRIORITY_CODES } as const;

// Entrada aceita com ou sem acento ("crítica"); o value object Priority valida o valor.
const priorityInput = {
  type: 'string',
  minLength: 1,
  maxLength: 20,
  description: 'baixa, media, alta ou critica (formas com acento também são aceitas)',
  examples: ['critica'],
} as const;

const priorityChange = {
  type: 'object',
  required: ['from', 'to', 'reason', 'changedAt', 'previousSlaDueAt', 'slaDueAt'],
  properties: {
    from: priorityCode,
    to: priorityCode,
    reason: { type: ['string', 'null'] },
    changedAt: dateTime,
    previousSlaDueAt: dateTime,
    slaDueAt: dateTime,
  },
} as const;

const ticket = {
  type: 'object',
  required: [
    'id',
    'title',
    'description',
    'priority',
    'status',
    'openedAt',
    'slaDueAt',
    'priorityHistory',
    'closedAt',
    'slaBreached',
  ],
  properties: {
    id: { type: 'string' },
    title: { type: 'string' },
    description: { type: 'string' },
    priority: priorityCode,
    status: { type: 'string', enum: TICKET_STATUSES },
    openedAt: dateTime,
    slaDueAt: { ...dateTime, description: 'abertura + prazo da prioridade atual' },
    priorityHistory: { type: 'array', items: priorityChange },
    closedAt: {
      type: ['string', 'null'],
      format: 'date-time',
      description: 'instante do fechamento; null enquanto aberto',
    },
    slaBreached: {
      type: 'boolean',
      description:
        'prazo de SLA passou antes do fechamento (ou, se aberto, antes de agora); calculado na leitura',
    },
  },
} as const;

const error = (code: string) =>
  ({
    type: 'object',
    required: ['error', 'message'],
    properties: {
      error: { type: 'string', examples: [code] },
      message: { type: 'string' },
    },
  }) as const;

const ticketIdParams = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'string', minLength: 1, maxLength: 64 } },
} as const;

export const openTicketSchema = {
  tags: ['chamados'],
  summary: 'Abrir chamado',
  description: 'Abre um chamado e calcula o prazo de SLA pela prioridade.',
  body: {
    type: 'object',
    required: ['title', 'description', 'priority'],
    additionalProperties: false,
    properties: {
      title: { type: 'string', minLength: 1, maxLength: TITLE_MAX_LENGTH },
      description: { type: 'string', minLength: 1, maxLength: DESCRIPTION_MAX_LENGTH },
      priority: priorityInput,
    },
  },
  response: { 201: ticket, 400: error('validation_error') },
} as const;

export const getTicketSchema = {
  tags: ['chamados'],
  summary: 'Consultar chamado',
  description:
    'Devolve o chamado com o histórico de prioridade, o instante de fechamento e o indicador de SLA estourado.',
  params: ticketIdParams,
  response: { 200: ticket, 404: error('not_found') },
} as const;

export const changePrioritySchema = {
  tags: ['chamados'],
  summary: 'Mudar prioridade',
  description:
    'Muda a prioridade, recalcula o prazo de SLA a partir da abertura e registra a mudança no histórico. ' +
    'Pedir a prioridade atual não altera nada. Chamado fechado responde 409 ticket_closed.',
  params: ticketIdParams,
  body: {
    type: 'object',
    required: ['priority'],
    additionalProperties: false,
    properties: {
      priority: priorityInput,
      // Em branco após trim é rejeitado pelo domínio.
      reason: { type: 'string', minLength: 1, maxLength: REASON_MAX_LENGTH },
    },
  },
  response: {
    200: ticket,
    400: error('validation_error'),
    404: error('not_found'),
    409: error('ticket_closed'),
  },
} as const;

export const closeTicketSchema = {
  tags: ['chamados'],
  summary: 'Fechar chamado',
  description:
    'Fecha o chamado (status fechado, closedAt = agora) e publica TicketClosed. ' +
    'Fechar um chamado já fechado não altera nada.',
  params: ticketIdParams,
  response: { 200: ticket, 404: error('not_found') },
} as const;

export const listSlaBreachedSchema = {
  tags: ['chamados'],
  summary: 'Listar chamados abertos com SLA estourado',
  description:
    'Chamados abertos cujo prazo de SLA já passou, do mais atrasado para o menos atrasado.',
  response: {
    200: {
      type: 'object',
      required: ['items'],
      properties: { items: { type: 'array', items: ticket } },
    },
  },
} as const;

export const healthSchema = {
  tags: ['operação'],
  summary: 'Verificação de saúde',
  response: {
    200: { type: 'object', required: ['status'], properties: { status: { type: 'string' } } },
  },
} as const;
