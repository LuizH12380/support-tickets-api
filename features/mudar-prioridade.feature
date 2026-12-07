# language: pt
Funcionalidade: Mudar a prioridade de um chamado
  Como atendente
  Quero corrigir a prioridade de um chamado já aberto
  Para que o prazo de SLA reflita a urgência real e fique registrado por que ela mudou

  Contexto:
    Dado que agora é "2026-01-10T09:00:00Z"

  Esquema do Cenário: Prazo de SLA recalculado a partir da abertura
    Dado que eu abri um chamado com título "Impressora do faturamento", descrição "Não imprime notas" e prioridade "<de>"
    E que agora é "<quando>"
    Quando eu mudo a prioridade desse chamado para "<para>"
    Então a prioridade do chamado passa a ser "<código>"
    E o prazo de SLA é "<novo prazo>"
    E o evento "TicketPriorityChanged" foi publicado

    Exemplos:
      | de    | quando               | para    | código  | novo prazo           |
      | baixa | 2026-01-10T10:30:00Z | crítica | critica | 2026-01-10T13:00:00Z |
      | alta  | 2026-01-10T12:00:00Z | média   | media   | 2026-01-11T09:00:00Z |
      | média | 2026-01-10T15:00:00Z | crítica | critica | 2026-01-10T13:00:00Z |

  Cenário: Histórico de prioridade na consulta do chamado
    Dado que eu abri um chamado com título "VPN cai toda hora", descrição "Desde a troca do roteador" e prioridade "baixa"
    E que agora é "2026-01-10T10:00:00Z"
    E que eu mudei a prioridade desse chamado para "alta" com o motivo "Afeta o faturamento"
    E que agora é "2026-01-10T11:00:00Z"
    E que eu mudei a prioridade desse chamado para "crítica"
    Quando eu consulto esse chamado
    Então o histórico de prioridade do chamado é:
      | de    | para    | motivo              | em                   | prazo anterior       | novo prazo           |
      | baixa | alta    | Afeta o faturamento | 2026-01-10T10:00:00Z | 2026-01-13T09:00:00Z | 2026-01-10T17:00:00Z |
      | alta  | critica |                     | 2026-01-10T11:00:00Z | 2026-01-10T17:00:00Z | 2026-01-10T13:00:00Z |

  Cenário: Pedir a prioridade que o chamado já tem não altera nada
    Dado que eu abri um chamado com título "Teclado sem a tecla A", descrição "Troca simples" e prioridade "alta"
    Quando eu mudo a prioridade desse chamado para "alta"
    Então a prioridade do chamado passa a ser "alta"
    E o histórico de prioridade do chamado está vazio
    E o evento "TicketPriorityChanged" não foi publicado

  Cenário: Prioridade desconhecida é rejeitada
    Dado que eu abri um chamado com título "Mouse falhando", descrição "Clique duplo sozinho" e prioridade "baixa"
    Quando eu mudo a prioridade desse chamado para "urgentíssima"
    Então a mudança é rejeitada por dados inválidos
    E a prioridade registrada do chamado continua "baixa"

  Cenário: Motivo em branco é rejeitado
    Dado que eu abri um chamado com título "Mouse falhando", descrição "Clique duplo sozinho" e prioridade "baixa"
    Quando eu mudo a prioridade desse chamado para "alta" com o motivo "   "
    Então a mudança é rejeitada por dados inválidos
    E a prioridade registrada do chamado continua "baixa"

  Cenário: Mudar a prioridade de chamado inexistente
    Quando eu mudo a prioridade do chamado "00000000-0000-4000-8000-000000000000" para "alta"
    Então o chamado não é encontrado
