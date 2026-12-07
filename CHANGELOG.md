# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o projeto
adota o [Versionamento Semântico](https://semver.org/lang/pt-BR/).

## [Não lançado]

## [0.2.0] - 2026-12-07

### Adicionado

- `PATCH /tickets/:id/priority`: muda a prioridade de um chamado com motivo opcional
  (change OpenSpec `change-ticket-priority`).
- Prazo de SLA recalculado a partir da abertura com a nova prioridade
  ([ADR 0002](docs/adr/0002-recalculo-de-sla-ao-mudar-prioridade.md)).
- Histórico de prioridade (`priorityHistory`) no agregado `Ticket`, exposto em
  `GET /tickets/:id` e nas respostas de `POST`/`PATCH`.
- Evento de domínio `TicketPriorityChanged` (*Prioridade alterada*).
- Cenários BDD em `features/mudar-prioridade.feature`.
- Documentação OpenAPI 3.1 gerada dos schemas das rotas, com Swagger UI em `/docs`.
- `CHANGELOG.md`, `SECURITY.md`, templates de issue e PR e Dependabot (npm e GitHub Actions).

### Alterado

- Respostas de chamado passam a incluir `priorityHistory` (mudança aditiva).
- Rotas ganharam schemas de resposta, que também passam a serializar a saída.
- Glossário DDD e mapa de contextos incluem *Mudar prioridade*, *Histórico de prioridade*
  e *Prioridade alterada*.
- README com destaques, badges, diagrama de arquitetura e exemplos reais.

## [0.1.0] - 2026-12-04

### Adicionado

- `POST /tickets` para abrir chamado com título, descrição e prioridade
  (`baixa`, `media`, `alta`, `critica`, aceitando formas acentuadas).
- `GET /tickets/:id` para consultar chamado e `GET /health`.
- Prazo de SLA por prioridade (4 h / 8 h / 24 h / 72 h corridas) e evento `TicketOpened`.
- Agregado `Ticket`, value object `Priority`, `SlaPolicy`, repositório e publicador em memória.
- Cenários BDD em português, testes vitest, CI com lint, testes e `openspec validate --strict`.
- ADR 0001 (escolha de stack), glossário DDD e mapa de contextos.

[Não lançado]: https://github.com/LuizH12380/support-tickets-api/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/LuizH12380/support-tickets-api/compare/f4acfb6...v0.2.0
[0.1.0]: https://github.com/LuizH12380/support-tickets-api/commit/f4acfb6
