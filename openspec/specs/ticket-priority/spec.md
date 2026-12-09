# ticket-priority Specification

## Purpose

Permitir que o time de atendimento corrija a prioridade de um chamado depois da abertura,
mantendo o prazo de SLA coerente e um histórico auditável de cada mudança.

## Requirements

### Requirement: Mudar prioridade de um chamado
O sistema SHALL mudar a prioridade de um chamado existente via `PATCH /tickets/:id/priority` com corpo contendo `priority` e, opcionalmente, `reason`, e MUST responder `200` com o chamado atualizado.

#### Scenario: Elevar prioridade
- **WHEN** um chamado de prioridade `baixa` existe e o cliente envia `PATCH /tickets/{id}/priority` com prioridade `crítica`
- **THEN** a resposta é `200` e a prioridade retornada é `critica`

#### Scenario: Chamado inexistente
- **WHEN** o cliente envia `PATCH /tickets/00000000-0000-4000-8000-000000000000/priority` com prioridade `alta`
- **THEN** a resposta é `404` com `error` igual a `not_found`

### Requirement: Recalcular prazo de SLA a partir da abertura
Ao mudar a prioridade, o sistema MUST recalcular `slaDueAt` somando ao instante de abertura (e não ao instante da mudança) o prazo da política de SLA para a nova prioridade.

#### Scenario: Elevar de baixa para crítica
- **WHEN** um chamado `baixa` aberto em 2026-01-10T09:00:00Z tem a prioridade mudada para `critica` em 2026-01-10T10:30:00Z
- **THEN** o `slaDueAt` passa a ser 2026-01-10T13:00:00Z

#### Scenario: Rebaixar de alta para média
- **WHEN** um chamado `alta` aberto em 2026-01-10T09:00:00Z tem a prioridade mudada para `media` em 2026-01-10T12:00:00Z
- **THEN** o `slaDueAt` passa a ser 2026-01-11T09:00:00Z

### Requirement: Registrar histórico de prioridade
O sistema SHALL acrescentar ao `priorityHistory` do chamado, em ordem cronológica, uma entrada por mudança efetiva com prioridade anterior (`from`), nova (`to`), motivo (`reason`, ou `null`), instante (`changedAt`), prazo anterior (`previousSlaDueAt`) e novo prazo (`slaDueAt`), e MUST expor esse histórico em `GET /tickets/:id`.

#### Scenario: Consultar histórico após duas mudanças
- **WHEN** um chamado `baixa` tem a prioridade mudada para `alta` com motivo "Afeta o faturamento" e depois para `critica` sem motivo, e o cliente envia `GET /tickets/{id}`
- **THEN** o `priorityHistory` tem duas entradas, a primeira de `baixa` para `alta` com motivo "Afeta o faturamento" e a segunda de `alta` para `critica` com motivo `null`

#### Scenario: Chamado sem mudanças
- **WHEN** o cliente consulta um chamado recém-aberto
- **THEN** o `priorityHistory` é uma lista vazia

### Requirement: Publicar evento Prioridade alterada
O sistema MUST publicar o evento de domínio `TicketPriorityChanged` a cada mudança efetiva de prioridade, contendo o id do chamado, prioridades anterior e nova, motivo, prazo anterior e novo prazo.

#### Scenario: Evento publicado
- **WHEN** a prioridade de um chamado muda de `baixa` para `critica`
- **THEN** um evento `TicketPriorityChanged` de `baixa` para `critica` é publicado

### Requirement: Mudança para a mesma prioridade é idempotente
Quando a prioridade pedida for igual à atual, o sistema SHALL responder `200` com o chamado inalterado e SHALL NOT registrar entrada no histórico nem publicar evento.

#### Scenario: Repetir a prioridade atual
- **WHEN** um chamado `alta` recebe `PATCH /tickets/{id}/priority` com prioridade `alta`
- **THEN** a resposta é `200`, o `priorityHistory` continua vazio e nenhum `TicketPriorityChanged` é publicado

### Requirement: Rejeitar mudança inválida
O sistema MUST responder `400` com `error` igual a `validation_error` quando a prioridade estiver ausente ou for desconhecida, ou quando o motivo informado estiver em branco ou tiver mais de 500 caracteres, e SHALL NOT alterar o chamado.

#### Scenario: Prioridade desconhecida
- **WHEN** o cliente envia `PATCH /tickets/{id}/priority` com prioridade `urgentissima`
- **THEN** a resposta é `400` com `error` igual a `validation_error` e a prioridade do chamado não muda

#### Scenario: Motivo em branco
- **WHEN** o cliente envia `PATCH /tickets/{id}/priority` com prioridade `alta` e motivo composto só de espaços
- **THEN** a resposta é `400` e o histórico do chamado continua vazio

### Requirement: Bloquear mudança de prioridade em chamado fechado
O sistema MUST responder `409` com `error` igual a `ticket_closed` a `PATCH /tickets/:id/priority` quando o chamado estiver fechado, inclusive se a prioridade pedida for a atual, e SHALL NOT alterar o chamado, o histórico nem publicar evento.

#### Scenario: Mudar prioridade de chamado fechado
- **WHEN** um chamado `baixa` fechado recebe `PATCH /tickets/{id}/priority` com prioridade `critica`
- **THEN** a resposta é `409` com `error` igual a `ticket_closed`, a prioridade continua `baixa` e nenhum `TicketPriorityChanged` é publicado

#### Scenario: Prioridade inválida em chamado fechado
- **WHEN** um chamado fechado recebe `PATCH /tickets/{id}/priority` com prioridade `urgentissima`
- **THEN** a resposta é `400` com `error` igual a `validation_error`
