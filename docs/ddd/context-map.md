# Mapa de contextos

Visão estratégica do domínio fictício de suporte. Só o contexto **Atendimento** está
implementado neste repositório; os demais existem para mostrar as relações.

```mermaid
flowchart LR
    subgraph core["Core domain"]
        ATD["Atendimento<br/>(chamados, prioridade, SLA)"]
    end
    subgraph supporting["Supporting"]
        CLI["Clientes<br/>(cadastro de solicitantes)"]
        REL["Relatórios<br/>(indicadores de SLA)"]
    end
    subgraph generic["Generic"]
        NOT["Notificações<br/>(e-mail, push)"]
        IAM["Identidade e Acesso<br/>(login, papéis)"]
    end

    CLI -- "Customer/Supplier<br/>(Atendimento consome dados do solicitante via ACL)" --> ATD
    ATD -- "Eventos de domínio<br/>(Published Language: TicketOpened,<br/>TicketPriorityChanged, TicketClosed)" --> NOT
    ATD -- "Eventos de domínio<br/>(Published Language)" --> REL
    IAM -- "Conformist<br/>(Atendimento aceita o modelo de usuário)" --> ATD
```

## Classificação dos subdomínios

| Contexto | Tipo | Por quê |
|----------|------|---------|
| **Atendimento** | Core | É onde está a vantagem do negócio fictício: priorizar bem e cumprir o SLA. Merece o modelo mais rico e os testes de comportamento. |
| **Clientes** | Supporting | Necessário para saber quem abriu o chamado, mas sem regra diferenciadora. Modelo simples, feito sob medida. |
| **Relatórios** | Supporting | Consome eventos para indicadores (ex.: % de chamados no prazo). Útil, mas não diferencia. |
| **Notificações** | Generic | Enviar e-mail/push é problema resolvido; seria comprado ou terceirizado. |
| **Identidade e Acesso** | Generic | Autenticação é commodity; usaríamos um provedor pronto. |

## Relações

- **Clientes → Atendimento (Customer/Supplier + ACL):** Atendimento pede ao contexto
  Clientes os dados do solicitante e os traduz numa camada anticorrupção, sem deixar o
  modelo de Clientes vazar para dentro do agregado `Ticket`.
- **Atendimento → Notificações / Relatórios (Published Language):** Atendimento publica
  eventos de domínio (`TicketOpened`, `TicketPriorityChanged`, `TicketClosed`; futuramente
  `TicketSlaBreached`) num formato estável; os consumidores se adaptam a ele. `TicketClosed`
  já informa se o SLA foi estourado, o que basta para Relatórios medir "% dentro do SLA".
- **Identidade e Acesso → Atendimento (Conformist):** Atendimento adota o modelo de
  usuário do provedor de identidade como está.

Na fatia atual, os eventos ficam registrados no agregado (`pullEvents()`) e não são
publicados para fora; a integração real com Notificações está no roadmap.
