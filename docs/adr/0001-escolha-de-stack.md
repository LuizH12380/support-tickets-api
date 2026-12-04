# ADR 0001 — Escolha de stack

- **Status:** Aceito
- **Data:** 2026-12-04

## Contexto

O projeto é um backend pequeno e fictício de chamados de suporte, criado para exercitar
**DDD estratégico**, **BDD** e **fatiamento vertical**. Precisamos de uma stack que:

- deixe o modelo de domínio explícito e tipado (value objects, agregado, eventos);
- permita escrever cenários executáveis em português, lidos por qualquer pessoa do time;
- rode rápido em testes, sem banco nem rede externa;
- permita trocar a persistência depois sem tocar no domínio.

## Decisão

- **TypeScript (strict, ESM) em Node 22** — tipagem forte para o modelo de domínio e
  ecossistema amplo. Executado com `tsx` (sem etapa de build obrigatória em dev/teste).
- **Fastify 5** como adaptador HTTP — leve, com validação por JSON Schema embutida
  e `inject()` para testar rotas sem abrir porta.
- **vitest** para testes de unidade e de integração HTTP.
- **@cucumber/cucumber** para BDD, com features em português (`# language: pt`,
  `Funcionalidade`/`Cenário`/`Dado`/`Quando`/`Então`).
- **Repositório em memória atrás de uma porta** (`TicketRepository`) — o caso de uso
  depende só da interface; um adaptador de banco entra depois sem mudar o domínio.
- **Relógio e gerador de id injetáveis** (`Clock`, `IdGenerator`) para que o cálculo de
  prazo de SLA seja determinístico nos testes.
- Camadas: `domain` → `application` → `infra` (http, persistência), com a regra de
  dependência reforçada pelo ESLint (`no-restricted-imports`).
- **ESLint + typescript-eslint** e `tsc --noEmit` como lint. TypeScript fixado em `~6.0`
  porque o typescript-eslint atual ainda não suporta a 7.x.

## Alternativas consideradas

- **Express** — mais conhecido, mas sem validação de schema nativa nem `inject()`.
- **NestJS** — traz DI e módulos prontos, porém é pesado para uma fatia pequena e
  esconde as camadas que o projeto quer deixar visíveis.
- **Jest** — equivalente ao vitest, porém com configuração mais trabalhosa para ESM/TS.
- **Banco real (PostgreSQL/SQLite) desde o início** — adiado; a porta de repositório
  mantém a decisão reversível e os testes sem dependências externas.
- **Gherkin em inglês** — descartado: a linguagem ubíqua do contexto é o português.

## Consequências

- Testes rodam em segundos, sem rede ou banco.
- Os dados somem ao reiniciar o processo (repositório em memória) — aceitável para a fatia inicial.
- A troca de persistência exige apenas um novo adaptador que implemente `TicketRepository`.
- Há duas ferramentas de teste (vitest e cucumber); cada uma tem papel claro
  (unidade/HTTP vs. comportamento de negócio).
