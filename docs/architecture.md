# Arquitetura

## Objetivo

O Dashboard de Protocolos é uma SPA React/Vite de consulta operacional. Toda a
agregação atual acontece no navegador depois do carregamento inicial.

O backend próprio fica em `backend/` e expõe a mesma ideia de registro
normalizado via Fastify. O PostgreSQL é a fonte operacional alvo; o Apps Script
permanece como fonte de transição para importação.

## Visão geral

```mermaid
flowchart LR
  subgraph Google[Conta Google da equipe]
    P[(Planilha<br/>Caderno de Entrada<br/>uma aba por mês)]
    subgraph GAS[Apps Script]
      G1[doGet: confere a sessão e serve o Index.html]
      G2[getDashboardData: lê e padroniza as abas]
      G3[doPost: relatório diário com token]
    end
  end
  subgraph Browser[Navegador]
    S[sheetsService] --> C[DashboardContext]
    C --> H[useKPIs e utils/filtering]
    H --> UI[Componentes: Sidebar, FilterBar, KPICards, gráficos, RecentTable]
    S <--> LS[(localStorage)]
  end
  P --> G2
  G1 -->|HtmlService| Browser
  S -->|google.script.run| G2
  G3 --> G2
  B[backend/ Fastify + PostgreSQL<br/>alvo futuro, não usado hoje] -.-> S
```

Em produção o painel é servido pelo próprio Apps Script ([fluxos](flows.md)).
No desenvolvimento local, o Vite serve o mesmo código, com mock, `VITE_SHEETS_URL`
ou uma cópia em `dados-locais/`.

## Camadas

### Fonte

O frontend usa, nesta ordem:

1. `VITE_PROTOCOLS_API_URL`, quando configurada;
2. `VITE_SHEETS_URL`, apontando para o Web App do Apps Script;
3. dados mock, quando nenhuma URL estiver configurada.

### Serviço de dados

[`src/services/sheetsService.js`](../src/services/sheetsService.js):

- executa `fetch`;
- aceita `rows`, `data` ou array direto;
- valida payload;
- normaliza datas, canais, tipos, unidades e `Mes_Origem`;
- grava e lê cache do `localStorage`;
- devolve erro de rede, contrato ou estrutura.

### Estado global

[`DashboardContext.jsx`](../src/context/DashboardContext.jsx) mantém registros,
projeção filtrada, filtros, refresh, origem, timestamp e erros. O refresh
automático ocorre a cada 15 minutos.

### Projeções e interface

[`useKPIs.js`](../src/hooks/useKPIs.js) calcula indicadores e séries derivadas.
[`chartData.js`](../src/utils/chartData.js) mostra até sete categorias e só agrupa
o restante em `Outros` quando sobram duas ou mais. [`filtering.js`](../src/utils/filtering.js)
filtra os registros, calcula dias úteis, o período anterior, a série por dia ou
semana e as possíveis duplicidades, e leva os filtros ao endereço da página.

- `Sidebar`: navegação pelos blocos da página (fixa no computador, gaveta `<dialog>` no celular), bloco atual destacado, contagem de protocolos e fonte dos dados;
- `FilterBar`: filtros globais;
- `KPICards`: indicadores, com variação sobre o período anterior;
- `VolumeChart`: entradas por dia ou semana, com o período anterior em cinza;
- `BreakdownCharts`: rankings de canal, tipo e unidade; clicar numa barra filtra o painel;
- `Modal`: `<dialog>` nativo dos detalhes (Esc, foco preso e devolvido);
- `RecentTable`: busca, possíveis duplicidades (mesmo nº de processo ou de e-protocolo em mais de uma linha, em qualquer mês), ordenação, paginação, detalhe e CSV;
- `TriageCenter`: demonstração da triagem, no fim da página.

## Decisões de visualização

O cruzamento completo de tipo por unidade foi substituído por rankings
independentes porque uma matriz esparsa gera muitas barras vazias. O modal
explica a composição de `Outros` sem poluir a visão principal.

## Regras de dependência

- Componentes não chamam `fetch` diretamente.
- Contratos de payload são definidos em `protocolContract.js`.
- A troca para API REST ocorre no serviço, sem duplicar lógica na interface.
- Filtros não alteram `todosProtocolos`; criam `protocolosFiltrados`.

<!-- specsfy:documentator:start -->
## Componentes

| Tipo | Quantidade |
| --- | --- |
| Código | 38 |
| Testes | 4 |

## Diagramas

```mermaid
flowchart TD
  Application[Aplicação]
```

```mermaid
classDiagram
  class Application
```
<!-- specsfy:documentator:end -->
