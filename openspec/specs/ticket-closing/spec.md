# ticket-closing Specification

## Purpose

Permitir que o time de atendimento registre que um chamado foi resolvido, encerrando seu
ciclo de vida e congelando a medição do SLA.

## Requirements

### Requirement: Fechar chamado
O sistema SHALL fechar um chamado existente via `POST /tickets/:id/close`, mudando o status para `fechado` e registrando em `closedAt` o instante atual, e MUST responder `200` com o chamado atualizado.

#### Scenario: Fechar chamado aberto
- **WHEN** um chamado `alta` aberto em 2026-01-10T09:00:00Z é fechado em 2026-01-10T11:00:00Z
- **THEN** a resposta é `200` com `status` igual a `fechado` e `closedAt` igual a 2026-01-10T11:00:00Z

#### Scenario: Chamado inexistente
- **WHEN** o cliente envia `POST /tickets/00000000-0000-4000-8000-000000000000/close`
- **THEN** a resposta é `404` com `error` igual a `not_found`

### Requirement: Publicar evento Chamado fechado
O sistema MUST publicar o evento de domínio `TicketClosed` quando um chamado for fechado, contendo o id do chamado, o instante do fechamento, o prazo de SLA e se o SLA estava estourado no fechamento.

#### Scenario: Evento publicado
- **WHEN** um chamado aberto é fechado
- **THEN** um evento `TicketClosed` é publicado

### Requirement: Fechar chamado já fechado é idempotente
Quando o chamado já estiver fechado, o sistema SHALL responder `200` com o chamado inalterado (mesmo `closedAt`) e SHALL NOT publicar novo evento.

#### Scenario: Fechar duas vezes
- **WHEN** um chamado fechado em 2026-01-10T11:00:00Z recebe novo `POST /tickets/{id}/close` em 2026-01-10T12:00:00Z
- **THEN** a resposta é `200`, o `closedAt` continua 2026-01-10T11:00:00Z e só um `TicketClosed` foi publicado

### Requirement: Chamado aberto não tem instante de fechamento
O sistema SHALL expor `closedAt` igual a `null` em todo chamado com status `aberto`.

#### Scenario: Chamado recém-aberto
- **WHEN** o cliente consulta um chamado recém-aberto
- **THEN** o `closedAt` é `null`
