# Design

## Context

Primeira fatia do contexto Atendimento (ver `docs/ddd/`). O objetivo é exercitar DDD tático
mínimo dentro de uma fatia vertical completa, guiada por cenários BDD e TDD.

## Goals / Non-Goals

**Goals:**
- Agregado `Ticket` como única porta de entrada para criar chamados válidos.
- `Priority` e `SlaPolicy` como value object e política puros, sem I/O.
- Prazo de SLA determinístico em teste via relógio injetável.
- Repositório atrás de uma porta, com implementação em memória.

**Non-Goals:**
- Banco de dados, filas ou publicação real de eventos para outros contextos.
- Horas úteis/feriados no cálculo de SLA.

## Decisions

- **Códigos de prioridade sem acento na API** (`baixa`, `media`, `alta`, `critica`), aceitando
  também as formas acentuadas na entrada (`média`, `crítica`). A resposta sempre usa o código
  sem acento. Evita problemas de codificação em clientes HTTP e mantém a linguagem ubíqua.
- **`SlaPolicy` como objeto separado de `Priority`:** a política pode mudar (ex.: contrato,
  horário útil) sem mexer no value object. A política padrão é injetada no caso de uso.
- **Validação em duas camadas:** JSON Schema do Fastify garante forma e tipos; o domínio
  garante invariantes (título/descrição não vazios após `trim`, limites de tamanho). Ambos os
  erros viram `400` com corpo `{ "error": "validation_error", "message": "..." }`.
- **Eventos:** o agregado acumula eventos e o caso de uso os entrega a uma porta
  `DomainEventPublisher`. A implementação atual só guarda em memória.
- **Ids:** UUID v4 por `crypto.randomUUID`, atrás de `IdGenerator` para testes previsíveis.
- **Datas** serializadas em ISO 8601 UTC.

## Risks / Trade-offs

- [Dados perdidos ao reiniciar] → aceitável nesta fatia; porta pronta para adaptador de banco.
- [Horas corridas podem não refletir um SLA real] → registrado no roadmap; a política é isolada.
