# Tasks

## 1. Comportamento (BDD primeiro)

- [x] 1.1 Escrever `features/abrir-chamado.feature` com os cenários da spec e verificar que falham (`npm run test:bdd`)

## 2. Domínio

- [x] 2.1 `Priority` (parse com e sem acento, rejeita desconhecida) e verificar com testes de unidade
- [x] 2.2 `SlaPolicy` padrão (4h/8h/24h/72h) e verificar com testes de unidade por prioridade
- [x] 2.3 Agregado `Ticket.open` com invariantes de título/descrição, status `aberto`, `slaDueAt` e evento `TicketOpened`, verificado com testes de unidade

## 3. Aplicação

- [x] 3.1 Portas `TicketRepository`, `Clock`, `IdGenerator`, `DomainEventPublisher` e casos de uso `OpenTicket`/`GetTicket`, verificados com testes de unidade usando dublês em memória

## 4. Infra / HTTP

- [x] 4.1 Repositório em memória e relógio do sistema, verificados por testes de unidade
- [x] 4.2 Rotas Fastify `POST /tickets` (201/400) e `GET /tickets/:id` (200/404), verificadas com `app.inject()` em vitest
- [x] 4.3 Ligar os passos do cucumber à aplicação HTTP e verificar que todos os cenários passam

## 5. Entrega

- [x] 5.1 README com instalação, exemplo de uso real e roadmap, verificado executando o exemplo `curl` contra o servidor local
- [x] 5.2 Workflow de CI rodando lint, testes e `openspec validate --all --strict`, verificado executando as mesmas etapas localmente
