# Spec Delta

## ADDED Requirements

### Requirement: Bloquear mudança de prioridade em chamado fechado
O sistema MUST responder `409` com `error` igual a `ticket_closed` a `PATCH /tickets/:id/priority` quando o chamado estiver fechado, inclusive se a prioridade pedida for a atual, e SHALL NOT alterar o chamado, o histórico nem publicar evento.

#### Scenario: Mudar prioridade de chamado fechado
- **WHEN** um chamado `baixa` fechado recebe `PATCH /tickets/{id}/priority` com prioridade `critica`
- **THEN** a resposta é `409` com `error` igual a `ticket_closed`, a prioridade continua `baixa` e nenhum `TicketPriorityChanged` é publicado

#### Scenario: Prioridade inválida em chamado fechado
- **WHEN** um chamado fechado recebe `PATCH /tickets/{id}/priority` com prioridade `urgentissima`
- **THEN** a resposta é `400` com `error` igual a `validation_error`
