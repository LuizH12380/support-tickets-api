# language: pt
Funcionalidade: SLA estourado
  Como coordenador do atendimento
  Quero saber quais chamados passaram do prazo de SLA
  Para tratar primeiro o que está atrasado

  Contexto:
    Dado que agora é "2026-01-10T09:00:00Z"

  Esquema do Cenário: Indicador de SLA estourado em chamado aberto
    Dado que eu abri um chamado com título "Servidor de arquivos fora", descrição "Ninguém acessa a pasta" e prioridade "crítica"
    E que agora é "<agora>"
    Quando eu consulto esse chamado
    Então o SLA do chamado <situação>

    Exemplos:
      | agora                | situação         |
      | 2026-01-10T12:59:00Z | está no prazo    |
      | 2026-01-10T13:00:00Z | está no prazo    |
      | 2026-01-10T13:01:00Z | está estourado   |

  Cenário: Fechar dentro do prazo congela o SLA no prazo
    Dado que eu abri um chamado com título "Servidor de arquivos fora", descrição "Ninguém acessa a pasta" e prioridade "crítica"
    E que agora é "2026-01-10T12:00:00Z"
    E que eu fechei esse chamado
    E que agora é "2026-01-11T09:00:00Z"
    Quando eu consulto esse chamado
    Então o SLA do chamado está no prazo

  Cenário: Fechar depois do prazo registra SLA estourado
    Dado que eu abri um chamado com título "Servidor de arquivos fora", descrição "Ninguém acessa a pasta" e prioridade "crítica"
    E que agora é "2026-01-10T14:00:00Z"
    Quando eu fecho esse chamado
    Então o SLA do chamado está estourado

  Cenário: Listar chamados abertos com SLA estourado
    Dado que eu abri um chamado com título "Impressora do RH", descrição "Atolando papel" e prioridade "alta"
    E que eu abri um chamado com título "Sistema de ponto fora", descrição "Ninguém bate o ponto" e prioridade "crítica"
    E que eu abri um chamado com título "Troca de mouse", descrição "Botão gasto" e prioridade "média"
    E que eu abri um chamado com título "Wi-Fi da recepção", descrição "Sem sinal" e prioridade "crítica"
    E que eu fechei esse chamado
    E que agora é "2026-01-10T18:00:00Z"
    Quando eu listo os chamados com SLA estourado
    Então recebo, nesta ordem, os chamados com SLA estourado:
      | título                | prioridade | prazo                |
      | Sistema de ponto fora | critica    | 2026-01-10T13:00:00Z |
      | Impressora do RH      | alta       | 2026-01-10T17:00:00Z |

  Cenário: Nenhum chamado vencido
    Dado que eu abri um chamado com título "Troca de mouse", descrição "Botão gasto" e prioridade "média"
    E que agora é "2026-01-10T18:00:00Z"
    Quando eu listo os chamados com SLA estourado
    Então nenhum chamado com SLA estourado é listado
