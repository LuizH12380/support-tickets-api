# ticket-opening Specification

## Purpose

Permitir que um solicitante abra um chamado de suporte com prioridade e que o time saiba,
desde a abertura, qual é o prazo de SLA para resolvê-lo.

## Requirements

### Requirement: Abrir chamado
O sistema SHALL abrir um chamado a partir de título, descrição e prioridade, atribuindo um identificador único, status `aberto` e o instante de abertura, e MUST responder `201` com esses dados.

#### Scenario: Abrir chamado válido
- **WHEN** o cliente envia `POST /tickets` com título "Impressora não imprime", descrição "Fila travada desde cedo" e prioridade `alta`
- **THEN** a resposta é `201` com um `id`, `status` igual a `aberto`, a prioridade `alta` e o `openedAt` igual ao instante atual

#### Scenario: Prioridade informada com acento
- **WHEN** o cliente envia `POST /tickets` com prioridade `crítica`
- **THEN** a resposta é `201` e a prioridade retornada é `critica`

### Requirement: Calcular prazo de SLA pela prioridade
O sistema MUST calcular `slaDueAt` somando ao instante de abertura o prazo da política de SLA: crítica 4 horas, alta 8 horas, média 24 horas e baixa 72 horas.

#### Scenario: Chamado crítico
- **WHEN** um chamado de prioridade `critica` é aberto em 2026-01-10T09:00:00Z
- **THEN** o `slaDueAt` é 2026-01-10T13:00:00Z

#### Scenario: Chamado de prioridade baixa
- **WHEN** um chamado de prioridade `baixa` é aberto em 2026-01-10T09:00:00Z
- **THEN** o `slaDueAt` é 2026-01-13T09:00:00Z

### Requirement: Rejeitar entrada inválida
O sistema MUST responder `400` com `error` igual a `validation_error` quando título ou descrição estiverem ausentes, vazios ou acima do limite, ou quando a prioridade não for uma das conhecidas, e SHALL NOT criar o chamado.

#### Scenario: Prioridade desconhecida
- **WHEN** o cliente envia `POST /tickets` com prioridade `urgentissima`
- **THEN** a resposta é `400` com `error` igual a `validation_error`

#### Scenario: Título em branco
- **WHEN** o cliente envia `POST /tickets` com título composto só de espaços
- **THEN** a resposta é `400` e nenhum chamado é criado

### Requirement: Consultar chamado
O sistema SHALL retornar `200` com os dados do chamado em `GET /tickets/:id` quando ele existir, incluindo o histórico de prioridade (`priorityHistory`), o instante de fechamento (`closedAt`, ou `null`) e o indicador de SLA estourado (`slaBreached`), e MUST responder `404` quando não existir.

#### Scenario: Consultar chamado existente
- **WHEN** o cliente abre um chamado e em seguida envia `GET /tickets/{id}` com o id retornado
- **THEN** a resposta é `200` com o mesmo título, prioridade, status, `slaDueAt`, `priorityHistory` vazio, `closedAt` igual a `null` e `slaBreached` igual a `false`

#### Scenario: Consultar chamado inexistente
- **WHEN** o cliente envia `GET /tickets/00000000-0000-4000-8000-000000000000`
- **THEN** a resposta é `404` com `error` igual a `not_found`
