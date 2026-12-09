# ADR 0003 — Fechamento de chamado e SLA estourado calculado na leitura

- **Status:** Aceito
- **Data:** 2026-12-09

## Contexto

A change `close-ticket-and-sla-breach` dá ao chamado um ciclo de vida (`aberto` → `fechado`)
e torna visível se o prazo de SLA foi cumprido. É preciso decidir: o que acontece ao fechar
de novo, como responder a uma mudança de prioridade num chamado fechado e se o "SLA
estourado" é um dado gravado ou derivado.

## Decisão

1. **`slaBreached` é calculado na leitura** por `Ticket.isSlaBreached(now)`:
   aberto → `now > slaDueAt`; fechado → `closedAt > slaDueAt` (congelado no fechamento).
   No instante exato do prazo **ainda não** está estourado.
2. **Fechar é idempotente:** fechar um chamado já fechado responde `200` com o mesmo
   `closedAt` e não publica outro `TicketClosed` (mesmo princípio do ADR 0002).
3. **Chamado fechado não muda de prioridade:** `PATCH /tickets/:id/priority` responde
   `409 ticket_closed`, mesmo se a prioridade pedida for a atual. A validação da entrada
   (`400`) continua vindo antes.
4. **`TicketClosed` carrega `slaBreached`**, para que o contexto Relatórios calcule
   "% dentro do SLA" sem consultar o Atendimento.
5. **Ação explícita `POST /tickets/:id/close`**, e não `PATCH { status }`.

## Alternativas consideradas

- **Gravar `slaBreached` no agregado** — exigiria um job/agendador para virar o valor no
  vencimento; entre execuções o dado ficaria errado. Fica para quando houver o evento
  `TicketSlaBreached` (roadmap), que precisa do agendador de qualquer forma.
- **`409` ao fechar chamado já fechado** — explicita o "nada mudou", mas quebra retries.
- **Permitir no-op de mesma prioridade em chamado fechado** — consistente com o ADR 0002,
  mas deixa a regra "fechado não muda prioridade" com exceção; preferimos a regra simples.
- **`422` para o chamado fechado** — `409 Conflict` descreve melhor um conflito com o
  estado atual do recurso.

## Consequências

- `slaBreached` nunca fica desatualizado e não ocupa armazenamento; depende do relógio,
  que já é injetável (testes determinísticos).
- A listagem `GET /tickets/sla-breached` filtra por `slaDueAt < agora` em chamados abertos,
  o que um banco resolve com índice (`TicketRepository.findOpenDueBefore`).
- Reabrir chamado exigirá decidir se `closedAt` é apagado ou vira histórico (fora do escopo).
