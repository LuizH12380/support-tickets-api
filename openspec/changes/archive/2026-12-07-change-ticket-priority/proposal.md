# Proposal

## Why

Na fatia anterior a prioridade é decidida só na abertura. Na prática o atendente descobre
depois que o problema é mais (ou menos) grave do que parecia: a impressora "baixa" que
na verdade é a do faturamento vira "crítica". Sem poder mudar a prioridade, o prazo de SLA
fica errado e não há registro de quem/por que a urgência mudou — o que impede auditoria e
indicadores honestos no contexto Relatórios.

## What Changes

- Novo endpoint `PATCH /tickets/:id/priority` com corpo `{ "priority": "...", "reason": "..." }`
  (`reason` opcional, até 500 caracteres) que muda a prioridade de um chamado e responde
  `200` com o chamado atualizado.
- O prazo de SLA é **recalculado a partir do instante de abertura** com a nova prioridade
  (não a partir do momento da mudança).
- Cada mudança vira uma entrada no **histórico de prioridade** do chamado (`priorityHistory`:
  de, para, motivo, quando, prazo anterior e novo prazo).
- Novo evento de domínio **Prioridade alterada** (`TicketPriorityChanged`), publicado a cada
  mudança efetiva.
- Pedir a mesma prioridade que o chamado já tem é **idempotente**: responde `200`, sem nova
  entrada no histórico e sem evento.
- `GET /tickets/:id` (e a resposta do `POST /tickets`) passa a incluir `priorityHistory`
  (lista vazia para chamados sem mudança).
- Erros: `400 validation_error` (prioridade desconhecida, motivo vazio/longo, corpo inválido)
  e `404 not_found` (chamado inexistente).
- Fatia ponta a ponta: HTTP (Fastify) → caso de uso `ChangeTicketPriority` → agregado
  `Ticket.changePriority()` → repositório em memória → publicador de eventos.

Fora do escopo: autor da mudança (depende do contexto Identidade e Acesso), controle de
concorrência otimista, fechar chamado e regras por status, notificação real do evento.

## Capabilities

### New Capabilities
- `ticket-priority`: mudança de prioridade com recálculo do prazo de SLA, histórico e evento.

### Modified Capabilities
- `ticket-opening`: a consulta de chamado passa a expor o histórico de prioridade.

## Impact

- `src/domain`: `Ticket.changePriority()`, tipo `PriorityChange`, evento `TicketPriorityChanged`;
  snapshot ganha `priorityHistory` (snapshots antigos sem o campo continuam válidos).
- `src/application`: novo caso de uso `ChangeTicketPriority`.
- `src/infra/http`: nova rota `PATCH /tickets/:id/priority`.
- Novos cenários BDD em `features/mudar-prioridade.feature`.
- Novo ADR 0002 (regra de recálculo e idempotência). Glossário DDD atualizado.
