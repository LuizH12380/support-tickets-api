# ticket-sla-breach Specification

## Purpose

Tornar visível, na própria API, quais chamados passaram do prazo de SLA, para que o time
trate primeiro o que está atrasado.

## Requirements

### Requirement: Indicar SLA estourado
O sistema MUST expor `slaBreached` em toda resposta de chamado: para chamado aberto, `true` quando o instante atual for posterior a `slaDueAt`; para chamado fechado, `true` quando `closedAt` for posterior a `slaDueAt`. No instante exato do prazo o SLA SHALL NOT ser considerado estourado.

#### Scenario: Chamado aberto dentro do prazo
- **WHEN** um chamado `critica` aberto em 2026-01-10T09:00:00Z é consultado em 2026-01-10T12:59:00Z
- **THEN** o `slaBreached` é `false`

#### Scenario: Chamado aberto no instante exato do prazo
- **WHEN** um chamado `critica` aberto em 2026-01-10T09:00:00Z é consultado em 2026-01-10T13:00:00Z
- **THEN** o `slaBreached` é `false`

#### Scenario: Chamado aberto depois do prazo
- **WHEN** um chamado `critica` aberto em 2026-01-10T09:00:00Z é consultado em 2026-01-10T13:01:00Z
- **THEN** o `slaBreached` é `true`

#### Scenario: Chamado fechado dentro do prazo continua no prazo
- **WHEN** um chamado `critica` aberto em 2026-01-10T09:00:00Z é fechado em 2026-01-10T12:00:00Z e consultado em 2026-01-11T09:00:00Z
- **THEN** o `slaBreached` é `false`

#### Scenario: Chamado fechado depois do prazo
- **WHEN** um chamado `critica` aberto em 2026-01-10T09:00:00Z é fechado em 2026-01-10T14:00:00Z
- **THEN** o `slaBreached` é `true`

### Requirement: Listar chamados abertos com SLA estourado
O sistema SHALL responder `200` em `GET /tickets/sla-breached` com `items` contendo apenas os chamados abertos com SLA estourado no instante atual, ordenados por `slaDueAt` crescente, e SHALL NOT incluir chamados fechados nem chamados dentro do prazo.

#### Scenario: Apenas abertos vencidos, do mais atrasado ao menos atrasado
- **WHEN** existem, às 2026-01-10T18:00:00Z, um chamado `alta` aberto às 09:00 (vence 17:00), um `critica` aberto às 09:00 (vence 13:00), um `media` aberto às 09:00 (vence no dia seguinte) e um `critica` aberto às 09:00 e já fechado
- **THEN** `items` traz o chamado `critica` aberto e depois o `alta`, ambos com `slaBreached` igual a `true`

#### Scenario: Nenhum chamado vencido
- **WHEN** todos os chamados abertos estão dentro do prazo
- **THEN** a resposta é `200` com `items` vazio
