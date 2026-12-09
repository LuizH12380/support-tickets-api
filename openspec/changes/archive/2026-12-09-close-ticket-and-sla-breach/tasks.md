# Tasks

## 1. Comportamento (BDD primeiro)

- [x] 1.1 Escrever `features/fechar-chamado.feature` com os cenários da spec e verificar que falham (`npm run test:bdd`)
- [x] 1.2 Escrever `features/sla-estourado.feature` com os cenários da spec e verificar que falham (`npm run test:bdd`)

## 2. Domínio

- [x] 2.1 `Ticket.close()` muda o status para `fechado`, registra `closedAt` e o evento `TicketClosed`; fechar de novo é no-op, verificado com testes de unidade
- [x] 2.2 `changePriority()` em chamado fechado lança `TicketClosedError` sem alterar nada, verificado com testes de unidade
- [x] 2.3 `Ticket.isSlaBreached(now)` para aberto e fechado (limite exato não estoura), verificado com testes de unidade
- [x] 2.4 Snapshot com `closedAt` e `restore()` de snapshot antigo sem o campo, verificado com testes de unidade

## 3. Aplicação

- [x] 3.1 Caso de uso `CloseTicket` (carrega, fecha, salva, publica; `TicketNotFoundError`), verificado com testes de unidade
- [x] 3.2 `TicketView` com `slaBreached` calculado pelo relógio em todos os casos de uso, verificado com testes de unidade
- [x] 3.3 Caso de uso `ListSlaBreachedTickets` e `findOpenDueBefore()` no repositório em memória, verificados com testes de unidade

## 4. Infra / HTTP

- [x] 4.1 Rota `POST /tickets/:id/close` (200/404) e `409 ticket_closed` no `PATCH /tickets/:id/priority`, verificadas com `app.inject()` em vitest
- [x] 4.2 Rota `GET /tickets/sla-breached`, verificada com `app.inject()` em vitest
- [x] 4.3 OpenAPI documenta as novas rotas, `closedAt`, `slaBreached` e o `409`, verificado em `test/infra/openapi.test.ts`
- [x] 4.4 Passos do cucumber ligados à API e todos os cenários passando (`npm run test:bdd`)

## 5. Documentação

- [x] 5.1 ADR 0003 (fechamento idempotente, `409` e `slaBreached` calculado na leitura) e índice de ADRs, verificado por revisão
- [x] 5.2 Glossário DDD e mapa de contextos com *Fechar chamado*, *Chamado fechado* e *SLA estourado*, verificado por revisão
- [x] 5.3 README (roadmap, contrato, exemplos `curl`) e CHANGELOG 0.3.0, verificado executando os exemplos contra o servidor local
