# language: pt
Funcionalidade: Fechar chamado
  Como atendente
  Quero fechar um chamado quando o problema for resolvido
  Para encerrar o atendimento e congelar a medição do SLA

  Contexto:
    Dado que agora é "2026-01-10T09:00:00Z"

  Cenário: Fechar um chamado aberto
    Dado que eu abri um chamado com título "Impressora do faturamento", descrição "Não imprime notas" e prioridade "alta"
    E que agora é "2026-01-10T11:00:00Z"
    Quando eu fecho esse chamado
    Então o chamado fica com status "fechado"
    E o chamado foi fechado em "2026-01-10T11:00:00Z"
    E o evento "TicketClosed" foi publicado

  Cenário: Chamado aberto não tem instante de fechamento
    Dado que eu abri um chamado com título "VPN cai toda hora", descrição "Desde a troca do roteador" e prioridade "baixa"
    Quando eu consulto esse chamado
    Então o chamado não tem instante de fechamento

  Cenário: Fechar duas vezes não muda o fechamento
    Dado que eu abri um chamado com título "Teclado sem a tecla A", descrição "Troca simples" e prioridade "média"
    E que agora é "2026-01-10T11:00:00Z"
    E que eu fechei esse chamado
    E que agora é "2026-01-10T12:00:00Z"
    Quando eu fecho esse chamado
    Então o chamado fica com status "fechado"
    E o chamado foi fechado em "2026-01-10T11:00:00Z"
    E o evento "TicketClosed" foi publicado 1 vez

  Cenário: Chamado fechado não muda de prioridade
    Dado que eu abri um chamado com título "Mouse falhando", descrição "Clique duplo sozinho" e prioridade "baixa"
    E que eu fechei esse chamado
    Quando eu mudo a prioridade desse chamado para "crítica"
    Então a mudança é recusada porque o chamado está fechado
    E a prioridade registrada do chamado continua "baixa"
    E o evento "TicketPriorityChanged" não foi publicado

  Cenário: Fechar chamado inexistente
    Quando eu fecho o chamado "00000000-0000-4000-8000-000000000000"
    Então o chamado não é encontrado
