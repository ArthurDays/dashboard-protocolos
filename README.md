# Protocol Intelligence

Plataforma de acompanhamento e triagem assistida de protocolos, construída com React, Fastify, PostgreSQL e uma arquitetura preparada para agentes de IA com supervisão humana.

> O MVP agentic é determinístico, offline e utiliza somente dados simulados. Recomendações nunca alteram protocolos automaticamente.

## Visão do produto

Protocol Intelligence transforma um dashboard operacional em uma base de engenharia AI-native. O sistema consolida protocolos, calcula indicadores, acompanha SLA e oferece recomendações explicáveis de prioridade e roteamento.

O fluxo mantém **human-in-the-loop** em todas as decisões:

```mermaid
flowchart LR
  A[Protocolo] --> B[Validação e normalização]
  B --> C[Agente de triagem simulado]
  C --> D[Recomendação explicável]
  D --> E{Revisão humana}
  E -->|Aprovar| F[Decisão auditada]
  E -->|Rejeitar| F
  F --> G[Não aplicada automaticamente]
```

## Como o painel está em uso hoje

A equipe abre o painel por um link do Google Apps Script, com a conta Google. O
Apps Script serve o build deste repositório (`npm run build:gas`) e lê a planilha
"Caderno de Entrada", uma aba por mês. Os protocolos não passam pelo GitHub nem
por outro servidor.

```mermaid
flowchart LR
  P[(Planilha<br/>uma aba por mês)] --> G[Apps Script<br/>getDashboardData]
  G -->|google.script.run| N[Painel no navegador<br/>de quem tem acesso]
  R[Este repositório<br/>só código] -->|npm run build:gas| I[Index.html do Apps Script]
  I --> N
```

Os fluxos completos estão em [docs/flows.md](docs/flows.md).

## Capacidades

- painel com barra lateral, indicadores comparados ao período anterior, entradas por dia ou semana e filtros por mês, período, canal, tipo e unidade (o filtro vai junto no link);
- rankings de canal, tipo e unidade; clicar numa barra filtra o painel;
- tabela com busca, possíveis duplicidades pelo nº de processo ou de e-protocolo, detalhe e exportação CSV;
- leitura de abas com cabeçalhos diferentes, sem contar linhas reservadas só com a data;

- central de triagem com fila, prioridades, confiança média e alertas;
- recomendação estruturada de prioridade e unidade;
- justificativas, confiança e guardrails visíveis;
- trilha do agente: análise, recomendação, revisão humana e não execução;
- API REST Fastify protegida por chaves separadas de leitura e operação;
- persistência PostgreSQL com Prisma e ingestão idempotente;
- cálculo de SLA em dias úteis;
- fallback para Google Sheets, dados mock e cache local;
- CI independente para frontend e backend.

## Guardrails de IA

- campos do protocolo são tratados como dados não confiáveis;
- instruções inseridas no assunto não controlam o agente;
- o provider MVP não acessa rede nem modelos externos;
- toda recomendação nasce como `PENDING`;
- aprovação ou rejeição exige ação humana;
- dupla decisão é recusada;
- nenhuma chave operacional é incluída no bundle frontend;
- a interface identifica claramente toda simulação.

## Arquitetura

```text
React / Vite
  ├─ Dashboard, filtros e visualizações
  ├─ Central de triagem agentic
  └─ Demonstração local segura
              │
              ▼
Fastify / TypeScript
  ├─ Protocolos, KPIs e SLA
  ├─ Ingestão e movimentações
  └─ Recomendações e decisões auditáveis
              │
              ▼
Prisma / PostgreSQL
```

| Camada | Tecnologias |
| --- | --- |
| Frontend | React 19, Vite 8, Chart.js |
| Backend | Node.js, TypeScript, Fastify |
| Dados | PostgreSQL, Prisma |
| Qualidade | Node Test Runner, Vitest, Oxlint, GitHub Actions |
| Operação | Docker Compose, Nginx, Pino |
| Fonte atual | Google Sheets lido pelo Apps Script, que também serve o painel |

## Início rápido — demonstração frontend

```bash
npm install
npm run dev
```

Acesse `http://127.0.0.1:5173`. Sem configuração externa, o sistema usa dados simulados.

### Testar com uma cópia da planilha

Coloque a cópia em `dados-locais/caderno.json` (no formato do Apps Script) e crie
`.env.development.local` com `VITE_SHEETS_URL=/dados-locais/caderno.json`. Os dois
estão no `.gitignore`: nunca faça commit de dados reais.

## Publicar no Apps Script

```bash
npm test
npm run build:gas   # gera dist-gas/index.html, só código
```

Substitua o `Index.html` do projeto do Apps Script por esse arquivo, confira em
**Implantar → Testar implantações** e publique uma **Nova versão** da implantação
ativa. O passo a passo e como voltar à versão anterior estão em
[docs/operations.md](docs/operations.md#painel-publicado-no-apps-script).

## Stack completa com Docker

```bash
docker compose up --build
```

- Frontend: `http://127.0.0.1:8080`
- API: `http://127.0.0.1:3333/api/health`
- PostgreSQL: `localhost:5432`

As credenciais do `docker-compose.yml` são apenas defaults locais. Substitua-as antes de qualquer ambiente compartilhado.

## Comandos de qualidade

```bash
npm test
npm run lint
npm run build
npm run build:gas

cd backend
npm test
npm run build
npm run db:generate
```

## API de triagem

| Método | Rota | Responsabilidade |
| --- | --- | --- |
| `POST` | `/api/protocolos/:id/triagens` | Gerar recomendação pendente |
| `GET` | `/api/protocolos/:id/triagens` | Consultar histórico |
| `POST` | `/api/triagens/:id/decisao` | Aprovar ou rejeitar uma vez |

As rotas operacionais não devem ser chamadas diretamente pelo browser com uma chave privilegiada.

## Estrutura

```text
backend/                 API, domínio, Prisma e testes Vitest
src/components/          dashboard e experiência agentic
src/services/            contratos, fontes e provider simulado
tests/                   testes do frontend e regras puras
google-apps-script/      versão de referência do script (a publicada tem login e relatório diário)
docs/                    documentação técnica reconstruível
specs/                   especificações e evidências Specsfy
.github/workflows/       CI do frontend e backend
dados-locais/, dist-gas/ só na máquina (no .gitignore)
```

## Documentação

- [Portal técnico](docs/README.md)
- [Arquitetura](docs/architecture.md)
- [Fluxos e diagramas](docs/flows.md)
- [Banco de dados](docs/database.md)
- [Testes](docs/testing.md)
- [Operações](docs/operations.md)
- [Especificação da triagem agentic](specs/defined/0002-triagem-agentic-de-protocolos/spec.md)

## Roadmap

- [x] Provider simulado e substituível
- [x] Recomendações explicáveis
- [x] Aprovação humana auditável
- [x] Central de triagem e trilha do agente
- [x] CI de frontend e backend
- [ ] Autenticação institucional e autorização por recurso
- [ ] Integração segura entre frontend e API operacional
- [ ] Avaliações de qualidade do agente
- [ ] Provider externo com timeout, fallback e controle de custo
- [ ] RAG sobre documentos autorizados e sanitizados

## Privacidade e segurança

Protocolos podem conter dados pessoais. Os dados reais ficam na planilha e só chegam ao painel pelo Apps Script, para quem tem acesso; este repositório é público e guarda só código. Não use dados reais na demonstração nem em commits, não publique arquivos `.env` e não exponha chaves privadas em variáveis `VITE_*`. Antes de uso institucional, implemente autenticação, autorização, mascaramento, retenção e auditoria compatíveis com o ambiente.
