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
| **Prazo de SLA** | `slaDueAt` | Instante-limite para resolver o chamado: momento da abertura + tempo definido pela política de SLA. |
| **Status** | `TicketStatus` | Situação do chamado no ciclo de vida. Nesta fatia existe apenas `aberto`; `fechado` vem depois. |
| **Aberto em** | `openedAt` | Instante em que o chamado foi aberto, fornecido pelo relógio. |
| **Chamado aberto** (evento) | `TicketOpened` | Evento de domínio publicado quando um chamado é aberto. Outros contextos (ex.: Notificações) podem reagir a ele. |
| **Relógio** | `Clock` | Fonte do "agora". Injetável para tornar o cálculo de prazo determinístico em testes. |
| **Repositório de chamados** | `TicketRepository` | Porta (interface) para guardar e recuperar chamados; a implementação atual é em memória. |
| **SLA estourado** | — (futuro) | Situação em que o prazo de SLA passou e o chamado ainda não foi fechado. |

## Política de SLA vigente

| Prioridade | Prazo a partir da abertura |
|------------|---------------------------|
| crítica | 4 horas |
| alta | 8 horas |
| média | 24 horas |
| baixa | 72 horas |

Horas corridas (sem calendário útil) — simplificação deliberada da primeira fatia.

## Termos que evitamos

- "Ticket", "issue", "ocorrência" em conversas — usamos **chamado**.
- "Urgência" como sinônimo solto — usamos **prioridade**.
- "Deadline" — usamos **prazo de SLA**.
