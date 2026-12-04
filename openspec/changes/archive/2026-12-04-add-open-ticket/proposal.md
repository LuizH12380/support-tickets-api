# Proposal

## Why

O contexto Atendimento ainda não tem nenhum comportamento. A primeira fatia vertical precisa
provar o núcleo do domínio: abrir um chamado com prioridade e saber, desde o primeiro
instante, qual é o seu prazo de SLA. Sem isso não há o que priorizar nem o que medir.

## What Changes

- Novo endpoint `POST /tickets` que abre um chamado com título, descrição e prioridade
  (`baixa`, `media`, `alta`, `critica`) e responde `201` com `id`, `status: "aberto"`,
  `openedAt` e `slaDueAt`.
- Novo endpoint `GET /tickets/:id` que consulta um chamado aberto (`404` se não existir).
- Entrada inválida (campo ausente, vazio, longo demais ou prioridade desconhecida) responde `400`.
- Política de SLA por prioridade: crítica 4h, alta 8h, média 24h, baixa 72h (horas corridas).
- Evento de domínio `TicketOpened` registrado ao abrir o chamado.
- Fatia ponta a ponta: HTTP (Fastify) → caso de uso → agregado `Ticket` → repositório em memória.

Fora do escopo: mudar prioridade, fechar chamado, detectar SLA estourado, autenticação,
persistência em banco, calendário de horas úteis.

## Capabilities

### New Capabilities
- `ticket-opening`: abertura e consulta de chamados com cálculo de prazo de SLA pela prioridade.

### Modified Capabilities
<!-- nenhuma -->

## Impact

- Novo código em `src/domain`, `src/application` e `src/infra`.
- Novos cenários BDD em `features/abrir-chamado.feature`.
- Sem dependências externas além de Fastify.
