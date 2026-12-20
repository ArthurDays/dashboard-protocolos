// Slot 1 da paleta de referência da skill dataviz; cinza para "Outros" e para o período anterior.
export const SERIES_COLOR = '#257de0';
export const OTHER_COLOR = '#94a3b8';

/**
 * Mantém as maiores categorias e agrupa o restante em "Outros".
 * Só agrupa quando sobram duas ou mais: um "Outros" de um item só esconderia o nome dele.
 * `items` preserva a composição do agrupamento para drill-down no gráfico.
 */
export function aggregateTopN(entries, limit = 7) {
  const normalized = entries
    .map(([label, value]) => ({ label, value: Number(value) || 0 }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, 'pt-BR'));

  const top = normalized.slice(0, limit);
  const rest = normalized.slice(limit);

  if (rest.length < 2) return normalized.map((item) => ({ ...item, items: [] }));

  return [
    ...top.map((item) => ({ ...item, items: [] })),
    {
      label: 'Outros',
      value: rest.reduce((total, item) => total + item.value, 0),
      items: rest,
    },
  ];
}

export function aggregateObjectTopN(values, limit = 7) {
  return aggregateTopN(Object.entries(values), limit);
}
