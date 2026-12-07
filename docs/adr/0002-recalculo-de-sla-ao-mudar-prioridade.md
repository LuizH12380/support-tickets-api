# ADR 0002 — Recálculo do prazo de SLA ao mudar a prioridade

- **Status:** Aceito
- **Data:** 2026-12-07

## Contexto

Com `PATCH /tickets/:id/priority` (change `change-ticket-priority`) a prioridade de um
chamado pode mudar depois da abertura. O prazo de SLA (`slaDueAt`) depende da prioridade,
então é preciso decidir **a partir de quando** contar o novo prazo, o que fazer quando o
cliente pede a prioridade que o chamado já tem e onde guardar o histórico das mudanças.

## Decisão

1. **O novo prazo é contado a partir da abertura:** `slaDueAt = openedAt + horas(nova prioridade)`.
   O SLA mede a espera do solicitante, que começou quando ele abriu o chamado.
2. **Prazo no passado é válido.** Elevar a prioridade de um chamado antigo (ex.: `média`
   aberto às 09:00, elevado para `crítica` às 15:00) gera `slaDueAt` às 13:00 — já vencido.
   É a informação correta: o chamado está fora do SLA. Não é erro de validação.
3. **Mesma prioridade é no-op idempotente:** responde `200` sem nova entrada no histórico e
   sem publicar `TicketPriorityChanged`.
4. **Histórico dentro do agregado `Ticket`** (`priorityHistory`, append-only), com prazo
   anterior e novo em cada entrada.

## Alternativas consideradas

- **Contar o prazo a partir do momento da mudança** — mais simples de explicar ao atendente,
  mas permite "renovar" o prazo rebaixando e voltando a prioridade, e distorce os
  indicadores de SLA do contexto Relatórios.
- **Manter o prazo mais curto entre o antigo e o novo** — protege o solicitante ao rebaixar,
  mas faz o prazo depender do caminho percorrido e não só da prioridade atual; difícil de
  explicar e de testar.
- **Responder `409`/`422` para a mesma prioridade** — explicita o "nada mudou", mas
  quebra retries seguros do cliente.
- **Histórico derivado dos eventos (event sourcing)** — mais flexível, porém exige event
  store e projeções; desproporcional para esta fatia.

## Consequências

- O prazo é função pura de `openedAt` + prioridade atual: fácil de testar e de auditar.
- O histórico registra o prazo anterior, então dá para reconstruir a linha do tempo sem eventos.
- Um chamado pode ficar "estourado" no instante em que a prioridade sobe; a fatia de
  **SLA estourado** (roadmap) vai tornar isso visível na consulta.
- Snapshots antigos (sem `priorityHistory`) continuam legíveis: `restore()` assume lista vazia.
