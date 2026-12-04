# support-tickets-api

[![CI](https://github.com/LuizH12380/support-tickets-api/actions/workflows/ci.yml/badge.svg)](https://github.com/LuizH12380/support-tickets-api/actions/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)

Backend pequeno de **chamados de suporte** genérico e fictício: abrir um chamado com
prioridade (baixa, média, alta, crítica) e saber, já na abertura, qual é o **prazo de SLA**
para resolvê-lo.

> Domínio 100% inventado para estudo. Não representa nenhum sistema, empresa ou cliente real.

## Por que existe

É um projeto de portfólio para exercitar três práticas de engenharia:

- **DDD estratégico** — linguagem ubíqua, contexto delimitado *Atendimento* e mapa de
  contextos com subdomínios core/supporting/generic ([`docs/ddd/`](docs/ddd/)).
  No nível tático: agregado `Ticket`, value object `Priority`, política `SlaPolicy`
  e evento de domínio `TicketOpened`.
- **BDD** — o comportamento é descrito em cenários Gherkin em português
  ([`features/`](features/)) que rodam contra a API HTTP real (em memória).
- **Fatiamento vertical** — cada entrega atravessa todas as camadas
  (HTTP → caso de uso → domínio → repositório) e é especificada como uma change
  [OpenSpec](openspec/). A primeira fatia é `add-open-ticket`.

Tudo feito com TDD: cenários e testes foram escritos (e falharam) antes do código.

## Requisitos

- Node.js 22.12+ (há um `.nvmrc`)
- npm

## Instalar, rodar e testar

```bash
npm install

npm run dev          # sobe a API em http://127.0.0.1:3000 com recarga
npm start            # sobe sem watch (PORT e HOST configuráveis por variável de ambiente)

npm test             # vitest (unidade + HTTP) e cucumber (BDD)
npm run test:unit    # só vitest
npm run test:bdd     # só cenários BDD
npm run lint         # ESLint + tsc --noEmit
npm run spec:validate  # openspec validate --all --strict (requer o CLI openspec)
```

## Exemplo de uso

Abrir um chamado crítico:

```bash
curl -i -X POST http://127.0.0.1:3000/tickets \
  -H 'content-type: application/json' \
  -d '{"title":"Impressora não imprime","description":"Fila travada desde cedo","priority":"crítica"}'
```

```http
HTTP/1.1 201 Created
location: /tickets/d8b9ae4d-9877-42eb-99c5-3d0e13788b73
content-type: application/json; charset=utf-8

{"id":"d8b9ae4d-9877-42eb-99c5-3d0e13788b73","title":"Impressora não imprime","description":"Fila travada desde cedo","priority":"critica","status":"aberto","openedAt":"2026-12-04T17:30:53.339Z","slaDueAt":"2026-12-04T21:30:53.339Z"}
```

Consultar:

```bash
curl http://127.0.0.1:3000/tickets/d8b9ae4d-9877-42eb-99c5-3d0e13788b73
```

Entrada inválida responde `400`:

```bash
curl -X POST http://127.0.0.1:3000/tickets -H 'content-type: application/json' \
  -d '{"title":"A","description":"B","priority":"urgentíssima"}'
# {"error":"validation_error","message":"prioridade inválida: \"urgentíssima\" (use baixa, media, alta, critica)"}
```

### Contrato

| Método | Rota | Sucesso | Erros |
|--------|------|---------|-------|
| `POST` | `/tickets` | `201` + header `location` | `400 validation_error` |
| `GET` | `/tickets/:id` | `200` | `404 not_found` |
| `GET` | `/health` | `200 {"status":"ok"}` | — |

Corpo do `POST`: `title` (1–120 caracteres), `description` (1–5000) e `priority`
(`baixa`, `media`, `alta`, `critica`; as formas com acento também são aceitas).
Datas em ISO 8601 UTC.

### Política de SLA

| Prioridade | Prazo |
|------------|-------|
| crítica | 4 h |
| alta | 8 h |
| média | 24 h |
| baixa | 72 h |

Horas corridas a partir da abertura. O relógio (`Clock`) é injetável, então os testes
usam um `FixedClock` e os prazos são determinísticos.

## Estrutura de pastas

```text
src/
  domain/          # Ticket (agregado), Priority, SlaPolicy, eventos, erros — sem dependências externas
  application/     # casos de uso (OpenTicket, GetTicket) e portas (TicketRepository, Clock, ...)
  infra/
    http/          # Fastify: rotas, schemas, mapeamento de erros (composition root)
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

- ADRs: [`docs/adr/`](docs/adr/README.md) — começando por [0001 — Escolha de stack](docs/adr/0001-escolha-de-stack.md)
- DDD: [glossário](docs/ddd/glossario.md) e [mapa de contextos](docs/ddd/context-map.md)
- OpenSpec: [`openspec/specs/`](openspec/specs/) (specs vivas) e [`openspec/changes/`](openspec/changes/) (histórico de changes)

## Roadmap (próximas fatias verticais)

1. **Mudar prioridade** — `PATCH /tickets/:id/priority` recalcula o `slaDueAt` a partir da
   abertura e publica `TicketPriorityChanged`.
2. **Fechar chamado** — `POST /tickets/:id/close`, status `fechado`, registra `closedAt`.
3. **SLA estourado** — indicar `slaBreached` na consulta e listar chamados abertos com prazo vencido.
4. Persistência em banco (novo adaptador de `TicketRepository`) e publicação real de eventos
   para o contexto Notificações.

## Licença

[MIT](LICENSE) © 2026 Luiz Henrique de Jesus
