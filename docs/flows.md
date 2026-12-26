# Fluxos

Diagramas do caminho dos dados, da planilha até a tela. Os exemplos usam nomes
genéricos: nenhum endereço de implantação, identificador da planilha ou dado de
protocolo aparece aqui.

## 1. Abrir o painel publicado

A equipe abre o link do Web App do Apps Script. O `doGet` confere a sessão Google
e devolve o `Index.html`, que é o build de arquivo único deste repositório. O
painel pede os dados ao próprio script, sem URL e sem chave no navegador.

```mermaid
sequenceDiagram
  autonumber
  actor Pessoa as Pessoa da equipe
  participant GAS as Apps Script (doGet)
  participant HTML as Painel (Index.html)
  participant Dados as getDashboardData
  participant Planilha as Planilha (abas mensais)

  Pessoa->>GAS: abre o link do painel
  GAS->>GAS: confere a sessão Google
  GAS-->>Pessoa: HtmlService devolve o Index.html
  HTML->>Dados: google.script.run.getDashboardData()
  Dados->>Planilha: lê as abas visíveis
  Planilha-->>Dados: valores de cada aba
  Dados-->>HTML: { headers, rows, timestamp, totalRows, totalAbas }
  HTML->>HTML: valida, normaliza e guarda no cache local
  HTML-->>Pessoa: indicadores, gráficos e tabela
  loop a cada 15 minutos ou em "Atualizar agora"
    HTML->>Dados: nova leitura
  end
```

## 2. Escolha da fonte dos dados

`loadPayload` e `fetchSheetData`, em `src/services/sheetsService.js`, decidem de
onde os dados vêm. A mesma build funciona no Apps Script, no ambiente local e na
demonstração.

```mermaid
flowchart TD
  A[fetchSheetData] --> B{google.script.run existe?}
  B -- sim --> C[getDashboardData no Apps Script]
  B -- não --> D{VITE_PROTOCOLS_API_URL ou VITE_SHEETS_URL?}
  D -- sim --> E[fetch na URL configurada]
  D -- não --> F[Dados mock de demonstração]
  C --> G{Resposta com error: true?}
  E --> G
  G -- sim --> H[Erro de rede]
  G -- não --> I[validateProtocolPayload]
  I --> J[processRows]
  J --> K[Cache no localStorage]
  K --> L[Fonte: Planilha Caderno de Entrada]
  F --> M[Fonte: Dados de exemplo]
  H --> N{Há cache?}
  N -- sim --> O[Fonte: Cópia salva da última leitura, com aviso da data e hora]
  N -- não --> P[Tela de erro]
```

## 3. Das abas da planilha às linhas do painel

Cada aba mensal escreve os cabeçalhos do seu jeito. O Apps Script padroniza os nomes
antes de enviar, e o navegador padroniza os valores.

```mermaid
flowchart LR
  subgraph AppsScript[Apps Script]
    A1[Cabeçalho da aba] --> A2[normalizeHeader_: sem acento, espaços únicos, maiúsculas]
    A2 --> A3[Regras por prefixo: DATA, MEIO DE PROTOCOLIZAÇÃO, TIPO DE DOCUMENTO, UNIDADE...]
    A3 --> A4{Coluna A sem regra?}
    A4 -- sim --> A5[Coluna A vira DATA]
    A4 -- não --> A6[Colunas mapeadas]
    A5 --> A6
    A6 --> A7[formatDashboardCell_: Date em dd/mm/aaaa, traços viram vazio]
    A7 --> A8{Algum campo além da DATA?}
    A8 -- não --> A9[Linha reservada: ignorada]
    A8 -- sim --> A10[Linha enviada, com _aba e Mes_Origem]
  end
  subgraph Navegador
    B1[parseDate: só anos plausíveis] --> B2[normalizeCanal, normalizeTipoDocumento, normalizeUnidade]
    B2 --> B3[Registro normalizado]
  end
  A10 --> B1
```

OBSERVAÇÃO e as colunas sem regra ficam na planilha e não saem do Apps Script.

## 4. Filtros e projeções

Os filtros nunca alteram a lista completa: geram uma projeção. Eles também vão
para o endereço da página, para um link filtrado abrir igual para quem recebe.

```mermaid
flowchart TD
  F1[FilterBar] --> S[setFilters no DashboardContext]
  F2[Clique numa barra de BreakdownCharts] --> S
  F3[Endereço da página ao abrir] --> S
  S --> U[filtersToSearch: atualiza o endereço]
  S --> P[filterProtocols]
  T[(todosProtocolos)] --> P
  P --> PF[(protocolosFiltrados)]
  PF --> K[useKPIs: total, média por dia útil, digital x físico]
  PF --> V[buildVolumeSeries: período atual x anterior]
  PF --> R[Rankings de canal, tipo e unidade]
  PF --> D[findPossibleDuplicates: mesmo nº de processo ou e-protocolo]
  K --> UI[KPICards]
  V --> UI2[VolumeChart]
  R --> UI3[BreakdownCharts]
  D --> UI4[RecentTable]
```

## 5. Estados da carga

```mermaid
stateDiagram-v2
  [*] --> Carregando
  Carregando --> Pronto: dados válidos
  Carregando --> Cache: falha de rede com cache
  Carregando --> ErroEstrutura: falta coluna obrigatória
  Carregando --> ErroRede: falha de rede sem cache
  Pronto --> Carregando: 15 min ou "Atualizar agora"
  Cache --> Carregando: nova tentativa
  ErroRede --> Carregando: "Tentar de novo"
  ErroEstrutura --> Carregando: após corrigir a planilha
```

## 6. Publicar uma nova versão

O passo a passo completo está em [operations.md](operations.md#painel-publicado-no-apps-script).

```mermaid
flowchart TD
  A[Mudança no repositório] --> B[npm test, npm run lint, npm run build]
  B --> C[npm run build:gas]
  C --> D[dist-gas/index.html: só código, fora do Git]
  D --> E[Substitui o Index.html no editor do Apps Script e salva]
  E --> F[Implantar > Testar implantações]
  F --> G{Painel certo com os dados reais?}
  G -- não --> A
  G -- sim --> H[Gerenciar implantações > Nova versão]
  H --> I[Link da equipe passa a servir a versão nova]
  I -. problema .-> J[Voltar a implantação para a versão anterior]
```

## Onde os dados ficam

```mermaid
flowchart LR
  P[(Planilha no Google Drive)] -->|leitura no Apps Script, com login| N[Navegador de quem abriu o painel]
  N --> C[(localStorage: cache da última leitura)]
  R[Repositório público no GitHub] -->|só código e documentação| B[build:gas]
  B --> I[Index.html no Apps Script]
  L[(dados-locais/ e .env.*: só na máquina, no .gitignore)] -. teste local .-> N
```

- Os protocolos saem da planilha só pelo Apps Script, para quem tem acesso.
- O repositório, o build e esta documentação não contêm dados de protocolo,
  endereços de implantação nem identificadores da planilha.
- Para testar com uma cópia real, use `dados-locais/` (fora do Git), como descrito
  em [operations.md](operations.md).

<!-- specsfy:documentator:start -->
## Fluxo principal

```mermaid
flowchart LR
  Entrada --> Aplicação --> Saída
```

```mermaid
sequenceDiagram
  participant Cliente
  participant Aplicação
  Cliente->>Aplicação: requisição
```
<!-- specsfy:documentator:end -->
