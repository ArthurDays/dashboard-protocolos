import { useState } from 'react';
import { Bar } from 'react-chartjs-2';
import { BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip } from 'chart.js';
import Icon from './Icon';
import OtherItemsModal from './OtherItemsModal';
import { OTHER_COLOR, SERIES_COLOR } from '../utils/chartData';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });

/**
 * Ranking horizontal. Clicar numa barra chama `onSelect` (filtra o painel; clicar de novo limpa).
 * A tabela é o equivalente acessível: lista todas as categorias, inclusive as de "Outros".
 */
export default function RankingBarChart({ items, title, icon, modalTitle, onSelect, selected }) {
  const [otherItems, setOtherItems] = useState([]);
  const [asTable, setAsTable] = useState(false);
  const labels = items.map((item) => item.label);
  const total = items.reduce((sum, item) => sum + item.value, 0) || 1;
  const rows = items.flatMap((item) => (item.label === 'Outros' ? item.items : [item]));
  const isOther = (index) => index === items.length - 1 && labels[index] === 'Outros';
  const titleId = `chart-${title.replace(/\W+/g, '-').toLowerCase()}`;

  const data = {
    labels,
    datasets: [{
      data: items.map((item) => item.value),
      backgroundColor: items.map((_, index) => (isOther(index) ? OTHER_COLOR : SERIES_COLOR)),
      borderWidth: 0,
      borderRadius: 4,
      borderSkipped: false,
      barThickness: 20,
    }],
  };
  const options = {
    indexAxis: 'y',
    responsive: true,
    maintainAspectRatio: false,
    onHover: (event, elements) => { event.native.target.style.cursor = elements.length ? 'pointer' : 'default'; },
    onClick: (_event, elements) => {
      const item = items[elements[0]?.index];
      if (!item) return;
      if (item.label === 'Outros') setOtherItems(item.items);
      else onSelect?.(item.label);
    },
    scales: {
      x: { beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { color: '#64748b', precision: 0 }, border: { display: false } },
      y: { grid: { display: false }, ticks: { color: '#334155', font: { family: "'Inter', sans-serif", size: 11, weight: '600' } }, border: { color: '#e2e8f0' } },
    },
    plugins: {
      legend: { display: false },
      tooltip: { backgroundColor: '#0f172a', titleColor: '#fff', bodyColor: '#cbd5e1', cornerRadius: 8, padding: 12, callbacks: { label: (context) => ` ${context.raw} protocolos (${percent.format(context.raw / total)})` } },
    },
  };

  return (
    <section className="glass-card chart-container" aria-labelledby={titleId}>
      <div className="chart-header">
        <h2 className="chart-title" id={titleId}><Icon name={icon} />{title}</h2>
        <button className="btn btn-ghost btn-small" type="button" onClick={() => setAsTable(!asTable)} aria-pressed={asTable}>
          <Icon name={asTable ? 'chart' : 'table'} size={14} />{asTable ? 'Ver gráfico' : 'Ver tabela'}
        </button>
      </div>
      {!items.length ? <p className="table-empty">Nenhum dado disponível.</p> : asTable ? (
        <div className="chart-table-wrapper">
          <table className="modal-table chart-table">
            <thead><tr><th>Categoria</th><th>Qtd.</th><th>%</th>{onSelect && <th><span className="sr-only">Filtro</span></th>}</tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.label}>
                <td>{row.label}</td><td className="num">{row.value}</td><td className="num">{percent.format(row.value / total)}</td>
                {onSelect && <td><button className="btn btn-ghost btn-small" type="button" onClick={() => onSelect(row.label)} aria-pressed={selected === row.label}>{selected === row.label ? 'Limpar' : 'Filtrar'}</button></td>}
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <div className="chart-wrapper ranking-chart-wrapper" role="img" aria-label={`${title}: ${items.map((item) => `${item.label} ${item.value}`).join(', ')}`}>
          <Bar data={data} options={options} />
        </div>
      )}
      {selected && <p className="chart-hint">Filtrando por <strong>{selected}</strong>. Clique na barra de novo para limpar.</p>}
      <OtherItemsModal items={otherItems} title={modalTitle} onClose={() => setOtherItems([])} />
    </section>
  );
}
