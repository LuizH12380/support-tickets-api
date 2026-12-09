# support-tickets-api

[![CI](https://github.com/LuizH12380/support-tickets-api/actions/workflows/ci.yml/badge.svg)](https://github.com/LuizH12380/support-tickets-api/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/LuizH12380/support-tickets-api)](https://github.com/LuizH12380/support-tickets-api/releases)
[![Licença: MIT](https://img.shields.io/github/license/LuizH12380/support-tickets-api)](LICENSE)
![Node](https://img.shields.io/badge/node-%3E%3D22.12-339933?logo=node.js&logoColor=white)
![TypeScript](https://img.shields.io/github/package-json/dependency-version/LuizH12380/support-tickets-api/dev/typescript?logo=typescript&logoColor=white)
![Fastify](https://img.shields.io/github/package-json/dependency-version/LuizH12380/support-tickets-api/fastify?logo=fastify)

Backend pequeno de **chamados de suporte** genérico e fictício: abrir um chamado com
prioridade (baixa, média, alta, crítica), saber já na abertura qual é o **prazo de SLA** e
**mudar a prioridade** depois, com o prazo recalculado e um histórico auditável, **fechar** o
chamado quando resolvido e ver quais chamados estão com o **SLA estourado**.

> Domínio 100% inventado para estudo. Não representa nenhum sistema, empresa ou cliente real.

## Destaques

- **DDD de verdade, não só pastas:** agregado `Ticket` que protege a invariante
  prioridade ↔ prazo de SLA ↔ histórico ↔ status (fechado não muda prioridade), value object
  `Priority`, política `SlaPolicy`, eventos de domínio (`TicketOpened`, `TicketPriorityChanged`,
  `TicketClosed`) e
  [linguagem ubíqua](docs/ddd/glossario.md) documentada.
- **BDD em português:** cenários Gherkin ([`features/`](features/)) executados contra a API
  HTTP real (em memória) com relógio controlado.
- **Spec-Driven Development:** cada fatia nasce como change [OpenSpec](openspec/) validada no CI
  e é arquivada como spec viva.
- **Decisões registradas:** [ADRs](docs/adr/README.md), como o recálculo do SLA a partir da abertura
  e o `slaBreached` calculado na leitura (sem job de fundo).
- **Contrato navegável:** OpenAPI 3.1 gerado dos próprios schemas de validação, com Swagger UI em `/docs`.
- **TDD e regra de dependência verificada:** testes antes do código; o ESLint impede o domínio de importar infra.

## Por que existe

É um projeto de portfólio para exercitar três práticas de engenharia:

- **DDD estratégico** — linguagem ubíqua, contexto delimitado *Atendimento* e mapa de
  contextos com subdomínios core/supporting/generic ([`docs/ddd/`](docs/ddd/)).
  No nível tático: agregado `Ticket`, value object `Priority`, política `SlaPolicy`
  e eventos de domínio `TicketOpened`, `TicketPriorityChanged` e `TicketClosed`.
- **BDD** — o comportamento é descrito em cenários Gherkin em português
  ([`features/`](features/)) que rodam contra a API HTTP real (em memória).
- **Fatiamento vertical** — cada entrega atravessa todas as camadas
  (HTTP → caso de uso → domínio → repositório) e é especificada como uma change
  [OpenSpec](openspec/). Fatias entregues: `add-open-ticket`, `change-ticket-priority` e
  `close-ticket-and-sla-breach`.

Tudo feito com TDD: cenários e testes foram escritos (e falharam) antes do código.

## Arquitetura

```mermaid
flowchart LR
    client(["Cliente HTTP<br/>curl / Swagger UI"])
    subgraph infra["infra"]
        http["http/app.ts<br/>Fastify + JSON Schema<br/>(OpenAPI em /docs)"]
        repo["persistence/<br/>InMemoryTicketRepository"]
        pub["events/<br/>InMemoryEventPublisher"]
        clock["clock.ts<br/>SystemClock / FixedClock"]
    end
    subgraph application["application"]
        uc["Casos de uso<br/>OpenTicket · GetTicket<br/>ChangeTicketPriority · CloseTicket<br/>ListSlaBreachedTickets"]
        ports["Portas<br/>TicketRepository · Clock<br/>IdGenerator · DomainEventPublisher"]
    end
    subgraph domain["domain"]
        ticket["Ticket (agregado)<br/>priorityHistory · close()<br/>isSlaBreached()"]
        vo["Priority · SlaPolicy"]
        ev["Eventos<br/>TicketOpened<br/>TicketPriorityChanged<br/>TicketClosed"]
    end

    client --> http --> uc
    uc --> ports
    uc --> ticket
    ticket --> vo
    ticket --> ev
    repo -. implementa .-> ports
    pub -. implementa .-> ports
    clock -. implementa .-> ports
```

As setas sólidas são dependências de código; as pontilhadas, implementações de portas.
`domain` não conhece `application` nem `infra`, e `application` não conhece `infra`.

## Requisitos

- Node.js 22.12+ (há um `.nvmrc`)
- npm

## Instalar, rodar e testar

```bash
npm install

npm run dev          # sobe a API em http://127.0.0.1:3000 com recarga (docs em /docs)
npm start            # sobe sem watch (PORT e HOST configuráveis por variável de ambiente)

npm test             # vitest (unidade + HTTP) e cucumber (BDD)
npm run test:unit    # só vitest
npm run test:bdd     # só cenários BDD
npm run lint         # ESLint + tsc --noEmit
npm run spec:validate  # openspec validate --all --strict (requer o CLI openspec)
```

## Exemplo de uso

Saídas abaixo copiadas de execuções reais (`npm start`). As duas primeiras são de 2026-12-07
(v0.2.0); desde a v0.3.0 toda resposta de chamado também traz `closedAt` e `slaBreached`.

Abrir um chamado de prioridade baixa:

```bash
curl -s -X POST http://127.0.0.1:3000/tickets \
  -H 'content-type: application/json' \
  -d '{"title":"Impressora do faturamento","description":"Não imprime notas fiscais","priority":"baixa"}'
```

```json
{"id":"e5fd84f3-201e-4042-adc2-d5583244a05b","title":"Impressora do faturamento","description":"Não imprime notas fiscais","priority":"baixa","status":"aberto","openedAt":"2026-12-07T17:24:49.663Z","slaDueAt":"2026-12-10T17:24:49.663Z","priorityHistory":[]}
```

Descobriu-se que é a impressora do faturamento: elevar para crítica. O prazo é recalculado
**a partir da abertura** (17:24 + 4 h = 21:24), não do momento da mudança
([ADR 0002](docs/adr/0002-recalculo-de-sla-ao-mudar-prioridade.md)):

```bash
curl -si -X PATCH http://127.0.0.1:3000/tickets/e5fd84f3-201e-4042-adc2-d5583244a05b/priority \
  -H 'content-type: application/json' \
  -d '{"priority":"crítica","reason":"Faturamento parado"}'
```

```http
HTTP/1.1 200 OK
content-type: application/json; charset=utf-8

{"id":"e5fd84f3-201e-4042-adc2-d5583244a05b","title":"Impressora do faturamento","description":"Não imprime notas fiscais","priority":"critica","status":"aberto","openedAt":"2026-12-07T17:24:49.663Z","slaDueAt":"2026-12-07T21:24:49.663Z","priorityHistory":[{"from":"baixa","to":"critica","reason":"Faturamento parado","changedAt":"2026-12-07T17:24:49.723Z","previousSlaDueAt":"2026-12-10T17:24:49.663Z","slaDueAt":"2026-12-07T21:24:49.663Z"}]}
```

`GET /tickets/:id` devolve o mesmo corpo, com o histórico. A mudança também publica o evento
`TicketPriorityChanged`. Pedir de novo a prioridade atual responde `200` sem nova entrada no
histórico nem evento.

Erros:

```bash
curl -s -X PATCH http://127.0.0.1:3000/tickets/e5fd84f3-201e-4042-adc2-d5583244a05b/priority \
  -H 'content-type: application/json' -d '{"priority":"urgentíssima"}'
# {"error":"validation_error","message":"prioridade inválida: \"urgentíssima\" (use baixa, media, alta, critica)"}

curl -s -X PATCH http://127.0.0.1:3000/tickets/00000000-0000-4000-8000-000000000000/priority \
  -H 'content-type: application/json' -d '{"priority":"alta"}'
# {"error":"not_found","message":"chamado não encontrado: 00000000-0000-4000-8000-000000000000"}
```

### Fechar chamado e SLA estourado

Saídas de uma execução real em 2026-12-09 (v0.3.0). Abrir um chamado crítico e fechá-lo:

```bash
curl -s -X POST http://127.0.0.1:3000/tickets/9e0ddc18-b2c5-4099-b622-ee0713fa900f/close
```

```json
{"id":"9e0ddc18-b2c5-4099-b622-ee0713fa900f","title":"Sistema de ponto fora","description":"Ninguém consegue bater o ponto","priority":"critica","status":"fechado","openedAt":"2026-12-09T17:11:51.099Z","slaDueAt":"2026-12-09T21:11:51.099Z","priorityHistory":[],"closedAt":"2026-12-09T17:11:51.129Z","slaBreached":false}
```

O fechamento publica `TicketClosed`. Fechar de novo responde `200` com o mesmo corpo (mesmo
`closedAt`, sem novo evento). Chamado fechado não muda de prioridade:

```bash
curl -s -X PATCH http://127.0.0.1:3000/tickets/9e0ddc18-b2c5-4099-b622-ee0713fa900f/priority \
  -H 'content-type: application/json' -d '{"priority":"baixa"}'
# {"error":"ticket_closed","message":"chamado fechado não aceita mudança de prioridade: 9e0ddc18-b2c5-4099-b622-ee0713fa900f"}

curl -s -X POST http://127.0.0.1:3000/tickets/00000000-0000-4000-8000-000000000000/close
# {"error":"not_found","message":"chamado não encontrado: 00000000-0000-4000-8000-000000000000"}
```

`slaBreached` é calculado na leitura ([ADR 0003](docs/adr/0003-fechamento-e-sla-estourado.md)):
para chamado aberto, `true` quando agora já passou de `slaDueAt`; para chamado fechado,
`true` quando o fechamento aconteceu depois do prazo (fica congelado). Os chamados
**abertos** com SLA estourado, do mais atrasado ao menos atrasado, ficam em:

```bash
curl -s http://127.0.0.1:3000/tickets/sla-breached
# {"items":[]}   (nessa execução nenhum prazo tinha vencido; com prazos vencidos, items traz os chamados)
```

Os cenários de [`features/sla-estourado.feature`](features/sla-estourado.feature) mostram a
listagem com prazos vencidos usando relógio controlado.

### Documentação interativa (OpenAPI)

Com a API no ar, abra <http://127.0.0.1:3000/docs> (Swagger UI). O documento OpenAPI 3.1
fica em `/docs/json` (ou `/docs/yaml`) e é gerado a partir dos mesmos JSON Schemas que
validam as requisições — não há contrato escrito à mão para ficar desatualizado.

### Contrato

| Método | Rota | Sucesso | Erros |
|--------|------|---------|-------|
| `POST` | `/tickets` | `201` + header `location` | `400 validation_error` |
| `GET` | `/tickets/:id` | `200` (inclui `priorityHistory`, `closedAt`, `slaBreached`) | `404 not_found` |
| `PATCH` | `/tickets/:id/priority` | `200` | `400 validation_error`, `404 not_found`, `409 ticket_closed` |
| `POST` | `/tickets/:id/close` | `200` (idempotente) | `404 not_found` |
| `GET` | `/tickets/sla-breached` | `200 {"items":[...]}` | — |
| `GET` | `/health` | `200 {"status":"ok"}` | — |
| `GET` | `/docs` | Swagger UI (`/docs/json`: OpenAPI 3.1) | — |

Corpo do `POST`: `title` (1–120 caracteres), `description` (1–5000) e `priority`
(`baixa`, `media`, `alta`, `critica`; as formas com acento também são aceitas).
Corpo do `PATCH`: `priority` e `reason` opcional (1–500 caracteres). Cada entrada de
`priorityHistory` tem `from`, `to`, `reason` (ou `null`), `changedAt`, `previousSlaDueAt` e
`slaDueAt`. Todo chamado tem `status` (`aberto` ou `fechado`), `closedAt` (`null` enquanto
aberto) e `slaBreached`. O `POST /tickets/:id/close` não tem corpo. Datas em ISO 8601 UTC.

### Política de SLA

| Prioridade | Prazo |
|------------|-------|
| crítica | 4 h |
| alta | 8 h |
| média | 24 h |
| baixa | 72 h |

Horas corridas a partir da abertura — inclusive quando a prioridade muda. O relógio (`Clock`) é injetável, então os testes
usam um `FixedClock` e os prazos são determinísticos.

## Estrutura de pastas

```text
src/
  domain/          # Ticket (agregado), Priority, SlaPolicy, eventos, erros — sem dependências externas
  application/     # casos de uso (OpenTicket, GetTicket, ChangeTicketPriority, CloseTicket,
                   #   ListSlaBreachedTickets) e portas
  infra/
    http/          # Fastify: rotas, mapeamento de erros (composition root), schemas.ts (validação + OpenAPI)
    persistence/   # InMemoryTicketRepository
    events/        # InMemoryEventPublisher
    clock.ts       # SystemClock / FixedClock
  main.ts          # sobe o servidor
features/          # cenários BDD em português + step definitions
test/              # testes vitest (domínio, aplicação, infra/HTTP)
docs/
  adr/             # decisões de arquitetura
  ddd/             # glossário (linguagem ubíqua) e mapa de contextos
openspec/          # specs vivas e changes (Spec-Driven Development)
```

A regra de dependência (`domain` não importa `application`/`infra`; `application` não
importa `infra`) é verificada pelo ESLint.

## Documentação

- ADRs: [`docs/adr/`](docs/adr/README.md) — [0001 — Escolha de stack](docs/adr/0001-escolha-de-stack.md),
  [0002 — Recálculo do SLA ao mudar prioridade](docs/adr/0002-recalculo-de-sla-ao-mudar-prioridade.md),
  [0003 — Fechamento e SLA estourado](docs/adr/0003-fechamento-e-sla-estourado.md)
- DDD: [glossário](docs/ddd/glossario.md) e [mapa de contextos](docs/ddd/context-map.md)
- OpenSpec: [`openspec/specs/`](openspec/specs/) (specs vivas) e [`openspec/changes/`](openspec/changes/) (histórico de changes)
- API: OpenAPI 3.1 + Swagger UI em `/docs` com o servidor no ar
- [CHANGELOG](CHANGELOG.md) e [política de segurança](SECURITY.md)

## Roadmap (próximas fatias verticais)

- [x] **Abrir e consultar chamado** com prazo de SLA pela prioridade (v0.1.0)
- [x] **Mudar prioridade** — `PATCH /tickets/:id/priority`, prazo recalculado a partir da
  abertura, histórico e evento `TicketPriorityChanged` (v0.2.0)
- [x] **Documentação OpenAPI** em `/docs` (v0.2.0)
- [x] **Fechar chamado** — `POST /tickets/:id/close`, status `fechado`, registra `closedAt`,
  evento `TicketClosed` e bloqueia mudança de prioridade em chamado fechado (v0.3.0)
- [x] **SLA estourado** — `slaBreached` na consulta e `GET /tickets/sla-breached` com os
  chamados abertos de prazo vencido (v0.3.0)
- [ ] **Listagem** — `GET /tickets` com filtros por prioridade e status, paginada.
- [ ] Persistência em banco (novo adaptador de `TicketRepository`) com controle de
  concorrência otimista, e publicação real de eventos para o contexto Notificações.
- [ ] Evento `TicketSlaBreached` no instante do vencimento (exige agendador) e reabrir chamado.
- [ ] **TypeScript 7** — o `tsc` 7.0 já compila o projeto sem erros, mas o `typescript-eslint`
  ainda não suporta TS 7 (peer `typescript <6.1.0`). Migrar quando houver suporte ou adotar
  TS 6 e TS 7 lado a lado (lint com a API do 6, typecheck com o 7). Até lá o Dependabot
  ignora majors do `typescript` (PR #4 fechado).

## Licença

[MIT](LICENSE) © 2026 Luiz Henrique de Jesus
