# Tasks

## 1. Comportamento (BDD primeiro)

- [ ] 1.1 Escrever `features/abrir-chamado.feature` com os cenários da spec e verificar que falham (`npm run test:bdd`)

## 2. Domínio

- [ ] 2.1 `Priority` (parse com e sem acento, rejeita desconhecida) e verificar com testes de unidade
- [ ] 2.2 `SlaPolicy` padrão (4h/8h/24h/72h) e verificar com testes de unidade por prioridade
- [ ] 2.3 Agregado `Ticket.open` com invariantes de título/descrição, status `aberto`, `slaDueAt` e evento `TicketOpened`, verificado com testes de unidade

## 3. Aplicação

- [ ] 3.1 Portas `TicketRepository`, `Clock`, `IdGenerator`, `DomainEventPublisher` e casos de uso `OpenTicket`/`GetTicket`, verificados com testes de unidade usando dublês em memória

## 4. Infra / HTTP

- [ ] 4.1 Repositório em memória e relógio do sistema, verificados por testes de unidade
- [ ] 4.2 Rotas Fastify `POST /tickets` (201/400) e `GET /tickets/:id` (200/404), verificadas com `app.inject()` em vitest
- [ ] 4.3 Ligar os passos do cucumber à aplicação HTTP e verificar que todos os cenários passam

## 5. Entrega

- [ ] 5.1 README com exemplo de uso e CI rodando lint, testes e `openspec validate --all --strict`, verificado com execução verde no GitHub Actions
