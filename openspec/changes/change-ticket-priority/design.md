# Design

## Context

Segunda fatia do contexto Atendimento. O agregado `Ticket` já calcula o prazo de SLA na
abertura via `SlaPolicy`. Agora ele precisa aceitar uma mudança de prioridade sem perder
a consistência entre prioridade, prazo e histórico — exatamente o tipo de invariante que
justifica ter um agregado.

## Goals / Non-Goals

**Goals:**
- Toda mudança de prioridade passa por `Ticket.changePriority()`, que atualiza prioridade,
  prazo de SLA e histórico na mesma operação e registra o evento.
- Histórico append-only, exposto na consulta do chamado.
- Comportamento determinístico em teste (relógio injetável, como na fatia anterior).

**Non-Goals:**
- Registrar o autor da mudança (precisa do contexto Identidade e Acesso).
- Controle de concorrência (versão/ETag) — o repositório em memória não precisa.
- Horas úteis no cálculo do prazo.

## Decisions

- **Prazo recalculado a partir da abertura** (`slaDueAt = openedAt + horas(nova prioridade)`),
  e não a partir do instante da mudança. O SLA mede quanto o solicitante esperou desde que
  abriu o chamado; recomeçar a contagem na mudança permitiria "esticar" o prazo rebaixando e
  subindo a prioridade. Consequência aceita: elevar a prioridade de um chamado antigo pode
  gerar um prazo já vencido — isso é informação correta (o SLA está estourado), não erro.
  Detalhado no ADR 0002.
- **Mesma prioridade = no-op idempotente.** `PATCH` com a prioridade atual responde `200`
  com o chamado inalterado, sem entrada no histórico e sem evento. Repetir a requisição
  (retry do cliente) não polui o histórico nem dispara notificações duplicadas.
- **Histórico dentro do agregado** (`priorityHistory: PriorityChange[]`), em ordem
  cronológica, cada entrada com `from`, `to`, `reason` (ou `null`), `changedAt`,
  `previousSlaDueAt` e `slaDueAt`. É pequeno (poucas mudanças por chamado) e precisa ser
  consistente com a prioridade atual, então vive no mesmo limite transacional.
  Alternativa descartada: reconstruir o histórico a partir dos eventos (event sourcing) —
  mais poder, mas muita infraestrutura para esta fatia.
- **Evento `TicketPriorityChanged`** (termo da linguagem ubíqua: *Prioridade alterada*) com
  `ticketId`, `from`, `to`, `reason`, `previousSlaDueAt`, `slaDueAt` e `occurredAt`.
  Identificador em inglês, seguindo a convenção do projeto (`TicketOpened`).
- **`reason` opcional**, aparado nas pontas, 1–500 caracteres quando informado; só espaços
  é `400`. Ausente vira `null` no histórico (campo sempre presente no JSON).
- **Compatibilidade do snapshot:** `Ticket.restore()` trata `priorityHistory` ausente como
  lista vazia, para que dados gravados pela fatia anterior continuem legíveis.
- **Rota:** `PATCH /tickets/:id/priority` (sub-recurso) em vez de `PATCH /tickets/:id`
  genérico: a intenção de negócio fica explícita na URL e o caso de uso é um só.

## Risks / Trade-offs

- [Escrita concorrente pode perder uma mudança] → sem efeito no repositório em memória;
  quando houver banco, adicionar versão no agregado (registrado no roadmap).
- [Resposta do `POST /tickets` ganha o campo `priorityHistory`] → mudança aditiva, não
  quebra clientes que ignoram campos desconhecidos.
