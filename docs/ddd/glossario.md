# Linguagem ubíqua — contexto Atendimento

Termos usados nas conversas, nos cenários BDD (`features/`), nas specs (`openspec/`) e no código.
A coluna "No código" mostra o nome do identificador correspondente.

| Termo | No código | Definição |
|-------|-----------|-----------|
| **Chamado** | `Ticket` | Pedido de ajuda registrado por um solicitante. É o agregado central do contexto: toda mudança de estado passa por ele. |
| **Abrir chamado** | `OpenTicket` / `Ticket.open()` | Ato de registrar um novo chamado com título, descrição e prioridade. Gera o evento *Chamado aberto*. |
| **Título** | `title` | Resumo curto do problema (1 a 120 caracteres, sem espaços nas pontas). |
| **Descrição** | `description` | Detalhamento livre do problema (1 a 5000 caracteres). |
| **Prioridade** | `Priority` | Grau de urgência do chamado: `baixa`, `média`, `alta` ou `crítica`. Value object imutável. |
| **Política de SLA** | `SlaPolicy` | Regra que define quanto tempo o time tem para resolver um chamado, conforme a prioridade. |
| **Prazo de SLA** | `slaDueAt` | Instante-limite para resolver o chamado: momento da abertura + tempo definido pela política de SLA para a prioridade **atual**. |
| **Status** | `TicketStatus` | Situação do chamado no ciclo de vida: `aberto` ou `fechado`. Só muda por *Fechar chamado*. |
| **Aberto em** | `openedAt` | Instante em que o chamado foi aberto, fornecido pelo relógio. |
| **Chamado aberto** (evento) | `TicketOpened` | Evento de domínio publicado quando um chamado é aberto. Outros contextos (ex.: Notificações) podem reagir a ele. |
| **Mudar prioridade** | `ChangeTicketPriority` / `Ticket.changePriority()` | Ato de corrigir a prioridade de um chamado já aberto, com motivo opcional. Recalcula o prazo de SLA **a partir da abertura** (ADR 0002). Pedir a prioridade atual não muda nada. |
| **Motivo** | `reason` | Justificativa livre de uma mudança de prioridade (1 a 500 caracteres). Opcional. |
| **Histórico de prioridade** | `priorityHistory` / `PriorityChange` | Lista cronológica e só de acréscimo das mudanças de prioridade de um chamado: de, para, motivo, quando, prazo anterior e novo prazo. |
| **Prioridade alterada** (evento) | `TicketPriorityChanged` | Evento de domínio publicado a cada mudança efetiva de prioridade, com prioridades e prazos anterior e novo. |
| **Fechar chamado** | `CloseTicket` / `Ticket.close()` | Ato de registrar que o problema foi resolvido: o status passa a `fechado` e o instante fica em *Fechado em*. Fechar de novo não muda nada. Chamado fechado não aceita *Mudar prioridade* (ADR 0003). |
| **Fechado em** | `closedAt` | Instante do fechamento, fornecido pelo relógio. `null` enquanto o chamado está aberto. |
| **Chamado fechado** (evento) | `TicketClosed` | Evento de domínio publicado quando um chamado é fechado, com o prazo de SLA e se ele foi estourado. Base para o indicador "% dentro do SLA" em Relatórios. |
| **Relógio** | `Clock` | Fonte do "agora". Injetável para tornar o cálculo de prazo determinístico em testes. |
| **Repositório de chamados** | `TicketRepository` | Porta (interface) para guardar e recuperar chamados; a implementação atual é em memória. |
| **SLA estourado** | `slaBreached` / `Ticket.isSlaBreached()` | O prazo de SLA passou antes do fechamento — ou, se o chamado ainda está aberto, antes de agora. No instante exato do prazo ainda não está estourado. Calculado na leitura, nunca gravado (ADR 0003). Pode acontecer no próprio instante em que a prioridade sobe. |
| **Chamados com SLA estourado** | `ListSlaBreachedTickets` | Lista dos chamados **abertos** com SLA estourado, do mais atrasado para o menos atrasado. |

## Política de SLA vigente

| Prioridade | Prazo a partir da abertura |
|------------|---------------------------|
| crítica | 4 horas |
| alta | 8 horas |
| média | 24 horas |
| baixa | 72 horas |

Horas corridas (sem calendário útil) — simplificação deliberada da primeira fatia.
Ao mudar a prioridade, o prazo é recalculado com a nova linha da tabela, sempre a partir da
abertura (ex.: `baixa` aberta às 09:00 e elevada a `crítica` às 10:30 vence às 13:00).


## Termos que evitamos

- "Ticket", "issue", "ocorrência" em conversas — usamos **chamado**.
- "Urgência" como sinônimo solto — usamos **prioridade**.
- "Deadline" — usamos **prazo de SLA**.
- "Resolver", "encerrar", "finalizar" como nome da operação — usamos **fechar chamado**.
- "Atrasado", "vencido", "fora do prazo" como nome técnico — usamos **SLA estourado**
  (nas conversas, "vencido" é aceitável como sinônimo informal).
- "Reclassificar", "escalar" para a troca de urgência — usamos **mudar prioridade**
  ("escalar" fica reservado para passar o chamado a outro nível de atendimento, se um dia existir).
