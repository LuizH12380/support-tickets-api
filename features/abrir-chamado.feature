# language: pt
Funcionalidade: Abrir chamado de suporte
  Como solicitante
  Quero abrir um chamado informando a prioridade
  Para saber até quando o time de atendimento deve resolvê-lo

  Contexto:
    Dado que agora é "2026-01-10T09:00:00Z"

  Esquema do Cenário: Prazo de SLA conforme a prioridade
    Quando eu abro um chamado com título "Impressora não imprime", descrição "Fila travada desde cedo" e prioridade "<prioridade>"
    Então o chamado é aberto com status "aberto"
    E o prazo de SLA é "<prazo>"
    E o evento "TicketOpened" foi publicado

    Exemplos:
      | prioridade | prazo                |
      | crítica    | 2026-01-10T13:00:00Z |
      | alta       | 2026-01-10T17:00:00Z |
      | média      | 2026-01-11T09:00:00Z |
      | baixa      | 2026-01-13T09:00:00Z |

  Cenário: Consultar um chamado aberto
    Dado que eu abri um chamado com título "Sem acesso ao e-mail", descrição "Senha expirada" e prioridade "média"
    Quando eu consulto esse chamado
    Então recebo o chamado com título "Sem acesso ao e-mail" e prioridade "media"
    E o prazo de SLA é "2026-01-11T09:00:00Z"

  Cenário: Prioridade desconhecida é rejeitada
    Quando eu abro um chamado com título "Monitor piscando", descrição "Desde ontem" e prioridade "urgentíssima"
    Então a abertura é rejeitada por dados inválidos
    E nenhum chamado foi registrado

  Cenário: Título em branco é rejeitado
    Quando eu abro um chamado com título "   ", descrição "Algo quebrou" e prioridade "alta"
    Então a abertura é rejeitada por dados inválidos
    E nenhum chamado foi registrado

  Cenário: Consultar chamado inexistente
    Quando eu consulto o chamado "00000000-0000-4000-8000-000000000000"
    Então o chamado não é encontrado
