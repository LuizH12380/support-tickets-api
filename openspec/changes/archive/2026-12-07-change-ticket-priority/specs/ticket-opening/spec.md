# Spec Delta

## MODIFIED Requirements

### Requirement: Consultar chamado
O sistema SHALL retornar `200` com os dados do chamado em `GET /tickets/:id` quando ele existir, incluindo o histórico de prioridade (`priorityHistory`), e MUST responder `404` quando não existir.

#### Scenario: Consultar chamado existente
- **WHEN** o cliente abre um chamado e em seguida envia `GET /tickets/{id}` com o id retornado
- **THEN** a resposta é `200` com o mesmo título, prioridade, status, `slaDueAt` e `priorityHistory` vazio

#### Scenario: Consultar chamado inexistente
- **WHEN** o cliente envia `GET /tickets/00000000-0000-4000-8000-000000000000`
- **THEN** a resposta é `404` com `error` igual a `not_found`
