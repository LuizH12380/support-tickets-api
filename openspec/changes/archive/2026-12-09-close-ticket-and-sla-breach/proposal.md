# Proposal

## Why

Até a v0.2.0 um chamado nasce `aberto` e nunca sai desse estado: não há como registrar que
o problema foi resolvido, e o prazo de SLA é só uma data — ninguém sabe, olhando a API, se
ele já passou. Sem isso o time não consegue cuidar primeiro do que está atrasado, e o
contexto Relatórios não tem como medir "% de chamados resolvidos dentro do SLA".

## What Changes

- Novo endpoint `POST /tickets/:id/close` que fecha um chamado: status passa a `fechado`,
  registra `closedAt` (instante do relógio) e responde `200` com o chamado.
- Novo evento de domínio **Chamado fechado** (`TicketClosed`), com o instante do fechamento
  e se o chamado foi fechado com o SLA estourado.
- Fechar um chamado já fechado é **idempotente**: `200`, mesmo `closedAt`, sem novo evento.
- **Chamado fechado não muda de prioridade:** `PATCH /tickets/:id/priority` em chamado
  fechado responde `409 ticket_closed` e não altera nada.
- Toda resposta de chamado passa a ter `closedAt` (`null` enquanto aberto) e
  **`slaBreached`**: `true` quando o prazo de SLA passou antes do fechamento (ou, se ainda
  aberto, antes de agora). Calculado na leitura, não armazenado.
- Nova listagem `GET /tickets/sla-breached`: chamados **abertos** com prazo vencido, do
  mais atrasado para o menos atrasado, no formato `{ "items": [...] }`.
- Fatia ponta a ponta: HTTP (Fastify) → casos de uso `CloseTicket` e `ListSlaBreachedTickets`
  → agregado `Ticket.close()` / `Ticket.isSlaBreached()` → repositório em memória → publicador.

Fora do escopo: reabrir chamado, motivo/solução do fechamento, autor do fechamento
(depende de Identidade e Acesso), evento `TicketSlaBreached` disparado no instante em que o
prazo vence (exige agendador), paginação e filtros da listagem geral (`GET /tickets`, fatia
própria no roadmap) e horas úteis.

## Capabilities

### New Capabilities
- `ticket-closing`: fechar chamado, `closedAt`, evento `TicketClosed` e idempotência.
- `ticket-sla-breach`: indicador `slaBreached` e listagem de chamados abertos com SLA vencido.

### Modified Capabilities
- `ticket-priority`: mudança de prioridade bloqueada em chamado fechado (`409`).
- `ticket-opening`: a consulta passa a expor `closedAt` e `slaBreached`.

## Impact

- `src/domain`: status `fechado`, `Ticket.close()`, `Ticket.isSlaBreached(now)`, evento
  `TicketClosed`, erro `TicketClosedError`; snapshot ganha `closedAt` (snapshots antigos sem
  o campo continuam válidos).
- `src/application`: casos de uso `CloseTicket` e `ListSlaBreachedTickets`; `TicketView` ganha
  `slaBreached` (calculado com o relógio); porta `TicketRepository.findOpenDueBefore()`.
- `src/infra/http`: rotas `POST /tickets/:id/close` e `GET /tickets/sla-breached`; erro `409`.
- Novos cenários BDD em `features/fechar-chamado.feature` e `features/sla-estourado.feature`.
- Novo ADR 0003. Glossário DDD, mapa de contextos e OpenAPI atualizados.
