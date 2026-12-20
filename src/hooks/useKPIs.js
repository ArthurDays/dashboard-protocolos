import { useMemo } from 'react';
import { useDashboard } from './useDashboard';
import { aggregateObjectTopN } from '../utils/chartData';
import { compareMonthOrigin, countBusinessDays, filterProtocols, previousPeriod, toDayKey } from '../utils/filtering';

const DIGITAL = ['E-mail', 'E-protocolo', 'Barramento', 'SEI'];
const FISICO = ['Balcão', 'Físico'];
const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function countBy(records, field) {
  return records.reduce((result, record) => {
    const key = record[field] || 'Não informado';
    result[key] = (result[key] || 0) + 1;
    return result;
  }, {});
}

export function useKPIs() {
  const { todosProtocolos, protocolosFiltrados, filters } = useDashboard();

  return useMemo(() => {
    const total = protocolosFiltrados.length;
    const dayKeys = protocolosFiltrados.map((record) => toDayKey(record._parsedDate || record.data)).filter(Boolean).sort();
    const periodo = { start: filters.dateStart || dayKeys[0] || '', end: filters.dateEnd || dayKeys.at(-1) || '' };
    const businessDays = countBusinessDays(periodo.start, periodo.end);
    const anterior = previousPeriod(periodo.start, periodo.end);
    // Mesmos filtros de canal, tipo e unidade, no período de mesmo tamanho logo antes.
    const anteriores = anterior ? filterProtocols(todosProtocolos, { ...filters, mes: 'Todos', dateStart: anterior.start, dateEnd: anterior.end }) : [];
    const digital = protocolosFiltrados.filter((r) => DIGITAL.includes(r.canal_entrada)).length;
    const fisico = protocolosFiltrados.filter((r) => FISICO.includes(r.canal_entrada)).length;
    const pct = (value) => Math.round((value / (total || 1)) * 100);
    const proporcaoCanais = countBy(protocolosFiltrados, 'canal_entrada');
    const meses = [...new Set(todosProtocolos.map((r) => r.mes_origem).filter(Boolean))].sort(compareMonthOrigin);

    return {
      totalGeral: total,
      periodo,
      anteriores,
      // null quando o período anterior não tem registros: sem base, não há variação a mostrar.
      variacao: anteriores.length ? Math.round(((total - anteriores.length) / anteriores.length) * 100) : null,
      mediaDiaria: decimal.format(total / (businessDays || 1)),
      comparativo: { digital, fisico, outros: total - digital - fisico, digitalPct: pct(digital), fisicoPct: pct(fisico) },
      proporcaoCanais,
      canaisAgrupados: aggregateObjectTopN(proporcaoCanais),
      tiposAgrupados: aggregateObjectTopN(countBy(protocolosFiltrados, 'tipo_documento')),
      unidadesAgrupadas: aggregateObjectTopN(countBy(protocolosFiltrados, 'unidade')),
      unidadesUnicas: [...new Set(todosProtocolos.map((r) => r.unidade).filter(Boolean))].sort(),
      canaisUnicos: [...new Set(todosProtocolos.map((r) => r.canal_entrada).filter(Boolean))].sort(),
      tiposUnicos: [...new Set(todosProtocolos.map((r) => r.tipo_documento).filter(Boolean))].sort(),
      mesesDisponiveis: meses.map((mes) => ({ val: mes, label: mes })),
    };
  }, [todosProtocolos, protocolosFiltrados, filters]);
}
