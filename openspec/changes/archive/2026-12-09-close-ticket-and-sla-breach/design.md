# Design

## Context

Terceira fatia do contexto Atendimento. O agregado `Ticket` já garante a coerência entre
prioridade, prazo de SLA e histórico. Agora ele ganha um ciclo de vida (`aberto` → `fechado`)
e a pergunta "o SLA estourou?" passa a ter resposta na API.

## Goals / Non-Goals

**Goals:**
- Toda transição de status passa por `Ticket.close()`, que protege as regras de estado
  (fechado não muda prioridade).
- `slaBreached` é sempre coerente com `slaDueAt`, `closedAt` e o relógio, sem job de fundo.
- Comportamento determinístico em teste (relógio injetável, como nas fatias anteriores).

**Non-Goals:**
- Reabrir chamado, motivo/solução do fechamento, autor do fechamento.
- Evento `TicketSlaBreached` emitido no instante do vencimento (precisa de agendador).
- Paginação da listagem (a fatia `GET /tickets` cuidará disso).

## Decisions

- **`slaBreached` calculado na leitura** (`Ticket.isSlaBreached(now)`), não armazenado:
  - chamado aberto: `now > slaDueAt`;
  - chamado fechado: `closedAt > slaDueAt` (fica congelado no fechamento).
  No instante exato do prazo ainda **não** está estourado. Guardar o valor exigiria um job
  para virá-lo de `false` para `true` no vencimento; calcular é barato e nunca fica
  desatualizado. Detalhado no ADR 0003.
- **Fechar é idempotente.** `POST /tickets/:id/close` em chamado já fechado responde `200`
  com o chamado inalterado (mesmo `closedAt`) e sem novo evento — mesmo raciocínio do
  ADR 0002: retries do cliente não podem duplicar notificações.
- **Mudar prioridade de chamado fechado é conflito de estado: `409 ticket_closed`.** A
  requisição é bem formada (não é `400`) e o recurso existe (não é `404`); o estado atual
  impede a operação. Vale inclusive para a prioridade atual: a regra é "fechado não aceita
  mudança de prioridade", sem exceções. Entrada inválida continua `400` (validação vem antes).
- **Evento `TicketClosed`** (*Chamado fechado*) com `ticketId`, `closedAt`, `slaDueAt`,
  `slaBreached` e `occurredAt`. O contexto Relatórios calcula "% dentro do SLA" só com ele.
- **Rota de ação `POST /tickets/:id/close`** em vez de `PATCH { status }`: o fechamento é
  uma intenção de negócio com regras próprias, não uma edição de campo. Sem corpo.
- **Listagem `GET /tickets/sla-breached`** (rota estática; o Fastify a prioriza sobre
  `/tickets/:id`). Só chamados abertos, ordenados por `slaDueAt` crescente (o mais atrasado
  primeiro), envelopados em `{ "items": [...] }` para poder ganhar paginação sem quebrar o
  contrato. A porta `TicketRepository` ganha `findOpenDueBefore(instant)` para que um
  adaptador de banco faça o filtro com índice em vez de carregar tudo.
- **Compatibilidade do snapshot:** `Ticket.restore()` trata `closedAt` ausente como `null`.

## Risks / Trade-offs

- [`slaBreached` depende do relógio do servidor] → aceitável; o relógio já define
  `openedAt` e `changedAt`.
- [Respostas ganham `closedAt` e `slaBreached`] → mudança aditiva; o enum de `status` ganha
  `fechado`, o que clientes que tratam o enum como fechado precisam acomodar.
- [Listagem sem paginação] → volume pequeno em memória; a fatia de listagem adiciona página.
