import { useDashboard } from '../hooks/useDashboard';
import { useKPIs } from '../hooks/useKPIs';
import RankingBarChart from './RankingBarChart';

export default function BreakdownCharts() {
  const { filters, setFilters } = useDashboard();
  const { canaisAgrupados, tiposAgrupados, unidadesAgrupadas } = useKPIs();
  // Clicar numa categoria filtra o painel inteiro; clicar na mesma de novo limpa o filtro.
  const toggle = (field) => (label) => setFilters({ [field]: filters[field] === label ? '' : label });

  return (
    <div className="charts-row" id="distribuicao">
      <RankingBarChart items={canaisAgrupados} title="Meios de Entrada" icon="inbox" modalTitle="Outros meios de entrada" onSelect={toggle('canal')} selected={filters.canal} />
      <RankingBarChart items={tiposAgrupados} title="Tipos de Documento" icon="files" modalTitle="Outros tipos de documento" onSelect={toggle('tipoDocumento')} selected={filters.tipoDocumento} />
      <RankingBarChart items={unidadesAgrupadas} title="Protocolos por Unidade" icon="building" modalTitle="Outras unidades" onSelect={toggle('unidade')} selected={filters.unidade} />
    </div>
  );
}
