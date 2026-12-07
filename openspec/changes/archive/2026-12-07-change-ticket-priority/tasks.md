# Tasks

## 1. Comportamento (BDD primeiro)

- [x] 1.1 Escrever `features/mudar-prioridade.feature` com os cenários da spec e verificar que falham (`npm run test:bdd`)

## 2. Domínio

- [x] 2.1 `Ticket.changePriority()` recalcula `slaDueAt` a partir da abertura, acrescenta entrada em `priorityHistory` e registra `TicketPriorityChanged`, verificado com testes de unidade
- [x] 2.2 Mesma prioridade é no-op (sem histórico, sem evento) e motivo inválido é rejeitado, verificado com testes de unidade
- [x] 2.3 Snapshot com `priorityHistory` e `restore()` de snapshot antigo sem o campo, verificado com testes de unidade

## 3. Aplicação

- [x] 3.1 Caso de uso `ChangeTicketPriority` (carrega, altera, salva, publica; `TicketNotFoundError` se não existir), verificado com testes de unidade usando dublês em memória

## 4. Infra / HTTP

- [x] 4.1 Rota `PATCH /tickets/:id/priority` (200/400/404) e `priorityHistory` no `GET /tickets/:id`, verificadas com `app.inject()` em vitest
- [x] 4.2 Passos do cucumber ligados à API e todos os cenários passando (`npm run test:bdd`)

## 5. Documentação

- [x] 5.1 ADR 0002 (recálculo a partir da abertura e idempotência) e índice de ADRs atualizado, verificado por revisão
- [x] 5.2 Glossário DDD e mapa de contextos com *Prioridade alterada* e *Histórico de prioridade*, verificado por revisão
- [x] 5.3 README com o novo endpoint e exemplo real de `curl`, verificado executando o exemplo contra o servidor local
