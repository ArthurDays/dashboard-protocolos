import { useMemo, useState } from 'react';
import { Line } from 'react-chartjs-2';
import { CategoryScale, Chart as ChartJS, Legend, LinearScale, LineElement, PointElement, Tooltip } from 'chart.js';
import { useDashboard } from '../hooks/useDashboard';
import { useKPIs } from '../hooks/useKPIs';
import { buildVolumeSeries } from '../utils/filtering';
import { OTHER_COLOR, SERIES_COLOR } from '../utils/chartData';
import Icon from './Icon';

ChartJS.register(CategoryScale, LinearScale, LineElement, PointElement, Tooltip, Legend);

const shortDate = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' });
const formatKey = (key) => shortDate.format(new Date(`${key}T00:00:00Z`));

export default function VolumeChart() {
  const { protocolosFiltrados } = useDashboard();
  const { periodo, anteriores } = useKPIs();
  const [asTable, setAsTable] = useState(false);
  const series = useMemo(
    () => buildVolumeSeries(protocolosFiltrados, anteriores, periodo.start, periodo.end),
    [protocolosFiltrados, anteriores, periodo.start, periodo.end],
  );
  const hasPrevious = series.previous.some(Boolean);
  const unit = series.step === 7 ? 'semana' : 'dia';
  const labels = series.labels.map((key) => (series.step === 7 ? `sem. ${formatKey(key)}` : formatKey(key)));

  const datasets = [
    { label: 'Período atual', data: series.current, borderColor: SERIES_COLOR, backgroundColor: SERIES_COLOR, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, tension: 0 },
  ];
  if (hasPrevious) datasets.push({ label: 'Período anterior', data: series.previous, borderColor: OTHER_COLOR, backgroundColor: OTHER_COLOR, borderWidth: 2, pointRadius: 0, pointHoverRadius: 5, tension: 0 });

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#64748b', maxRotation: 0, autoSkip: true, maxTicksLimit: 12 }, border: { color: '#e2e8f0' } },
      y: { beginAtZero: true, grid: { color: '#f1f5f9' }, ticks: { color: '#64748b', precision: 0 }, border: { display: false } },
    },
    plugins: {
      legend: { display: hasPrevious, position: 'top', align: 'end', labels: { color: '#334155', usePointStyle: true, pointStyle: 'line', font: { family: "'Inter', sans-serif", size: 12, weight: '600' } } },
      tooltip: { backgroundColor: '#0f172a', titleColor: '#fff', bodyColor: '#cbd5e1', cornerRadius: 8, padding: 12 },
    },
  };

  return (
    <section className="glass-card chart-container volume-card" id="evolucao" aria-labelledby="volume-title">
      <div className="chart-header">
        <h2 className="chart-title" id="volume-title"><Icon name="trend" />Entradas por {unit}</h2>
        <button className="btn btn-ghost btn-small" type="button" onClick={() => setAsTable(!asTable)} aria-pressed={asTable}>
          <Icon name={asTable ? 'chart' : 'table'} size={14} />{asTable ? 'Ver gráfico' : 'Ver tabela'}
        </button>
      </div>
      {!series.labels.length ? <p className="table-empty">Nenhum dado disponível.</p> : asTable ? (
        <div className="chart-table-wrapper">
          <table className="modal-table chart-table">
            <thead><tr><th>{series.step === 7 ? 'Semana de' : 'Dia'}</th><th>Período atual</th>{hasPrevious && <th>Período anterior</th>}</tr></thead>
            <tbody>{labels.map((label, index) => (
              <tr key={series.labels[index]}><td>{label}</td><td className="num">{series.current[index]}</td>{hasPrevious && <td className="num">{series.previous[index]}</td>}</tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <div className="chart-wrapper volume-chart-wrapper" role="img" aria-label={`Entradas por ${unit}, de ${formatKey(periodo.start)} a ${formatKey(periodo.end)}. Use Ver tabela para os valores.`}>
          <Line data={{ labels, datasets }} options={options} />
        </div>
      )}
    </section>
  );
}
