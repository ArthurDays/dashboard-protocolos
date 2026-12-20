export function toDayKey(value) {
  if (!value) return '';
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

const MONTHS = ['JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO', 'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO'];

// Aceita "MARÇO/2026" ou só "MARÇO" (aba sem ano): ordena pelo ano e depois pelo mês.
export function compareMonthOrigin(a, b) {
  const key = (value) => {
    const [month, year] = String(value).split('/');
    return Number(year || 0) * 12 + MONTHS.indexOf(month.trim());
  };
  return key(a) - key(b);
}

// shortcut: conta segunda a sexta e ignora feriados; usar a tabela Holiday do backend quando a API virar a fonte.
export function countBusinessDays(startKey, endKey) {
  if (!startKey || !endKey || startKey > endKey) return 0;
  const toDate = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
  let count = 0;
  for (const day = toDate(startKey), end = toDate(endKey); day <= end; day.setDate(day.getDate() + 1)) {
    if (day.getDay() !== 0 && day.getDay() !== 6) count += 1;
  }
  return count;
}

export function monthRange(monthValue, records) {
  const match = records.find((record) => record.mes_origem === monthValue);
  if (!match?._parsedDate) return { dateStart: '', dateEnd: '' };
  const year = match._parsedDate.getFullYear();
  const month = match._parsedDate.getMonth();
  return {
    dateStart: `${year}-${String(month + 1).padStart(2, '0')}-01`,
    dateEnd: `${year}-${String(month + 1).padStart(2, '0')}-${String(new Date(year, month + 1, 0).getDate()).padStart(2, '0')}`,
  };
}

export function filterProtocols(records, filters) {
  return records.filter((item) => {
    const itemDay = toDayKey(item._parsedDate || item.data);
    const matchesMonth = filters.mes === 'Todos' || filters.mes === 'Personalizado'
      || item.mes_origem === filters.mes;
    const matchesChannel = !filters.canal || item.canal_entrada === filters.canal;
    const matchesType = !filters.tipoDocumento || item.tipo_documento === filters.tipoDocumento;
    const matchesUnit = !filters.unidade || item.unidade === filters.unidade;
    const matchesStart = !filters.dateStart || itemDay >= filters.dateStart;
    const matchesEnd = !filters.dateEnd || itemDay <= filters.dateEnd;
    return matchesMonth && matchesChannel && matchesType && matchesUnit && matchesStart && matchesEnd;
  });
}

export const EMPTY_FILTERS = { mes: 'Todos', dateStart: '', dateEnd: '', canal: '', tipoDocumento: '', unidade: '' };

// Nomes curtos no endereço da página, para o link filtrado caber numa mensagem.
const URL_KEYS = { mes: 'mes', dateStart: 'de', dateEnd: 'ate', canal: 'canal', tipoDocumento: 'tipo', unidade: 'unidade' };

export function filtersFromSearch(search) {
  const params = new URLSearchParams(search);
  const filters = { ...EMPTY_FILTERS };
  for (const [field, key] of Object.entries(URL_KEYS)) {
    const value = params.get(key);
    if (value === null) continue;
    // Datas fora do formato AAAA-MM-DD seriam comparadas como texto e filtrariam errado.
    if ((field === 'dateStart' || field === 'dateEnd') && !/^\d{4}-\d{2}-\d{2}$/.test(value)) continue;
    filters[field] = value;
  }
  return filters;
}

export function filtersToSearch(filters) {
  const params = new URLSearchParams();
  for (const [field, key] of Object.entries(URL_KEYS)) {
    if (filters[field] && filters[field] !== EMPTY_FILTERS[field]) params.set(key, filters[field]);
  }
  const query = params.toString();
  return query ? `?${query}` : '';
}

const DAY_MS = 24 * 60 * 60 * 1000;
const keyToUtc = (key) => { const [y, m, d] = key.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const utcToKey = (time) => new Date(time).toISOString().slice(0, 10);
export const addDays = (key, days) => utcToKey(keyToUtc(key) + days * DAY_MS);
export const diffDays = (fromKey, toKey) => Math.round((keyToUtc(toKey) - keyToUtc(fromKey)) / DAY_MS);

// Período de mesmo tamanho logo antes do atual: base da comparação nos indicadores e no gráfico.
export function previousPeriod(startKey, endKey) {
  if (!startKey || !endKey || startKey > endKey) return null;
  const length = diffDays(startKey, endKey) + 1;
  return { start: addDays(startKey, -length), end: addDays(startKey, -1) };
}

/**
 * Conta protocolos por dia (até 62 dias) ou em blocos de 7 dias a partir do início.
 * `previous` usa os mesmos blocos, deslocados para o período anterior.
 */
export function buildVolumeSeries(current, previous, startKey, endKey) {
  if (!startKey || !endKey || startKey > endKey) return { labels: [], current: [], previous: [], step: 1 };
  const length = diffDays(startKey, endKey) + 1;
  const step = length > 62 ? 7 : 1;
  const buckets = Math.ceil(length / step);
  const prevStart = addDays(startKey, -length);
  const count = (records, fromKey) => {
    const values = Array(buckets).fill(0);
    for (const record of records) {
      const day = toDayKey(record._parsedDate || record.data);
      if (!day) continue;
      const index = Math.floor(diffDays(fromKey, day) / step);
      if (index >= 0 && index < buckets) values[index] += 1;
    }
    return values;
  };
  const labels = Array.from({ length: buckets }, (_, index) => addDays(startKey, index * step));
  return { labels, current: count(current, startKey), previous: count(previous, prevStart), step };
}

const normalizeName = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();

// Mesmo interessado e mesmo tipo de documento com até `windowDays` dias de diferença.
export function findPossibleDuplicates(records, windowDays = 7) {
  const groups = new Map();
  for (const record of records) {
    const day = toDayKey(record._parsedDate || record.data);
    const name = normalizeName(record.interessado);
    if (!day || !name) continue;
    const key = `${name}|${normalizeName(record.tipo_documento)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ record, day });
  }
  const duplicates = new Set();
  for (const items of groups.values()) {
    items.sort((a, b) => a.day.localeCompare(b.day));
    for (let i = 1; i < items.length; i += 1) {
      if (diffDays(items[i - 1].day, items[i].day) <= windowDays) {
        duplicates.add(items[i - 1].record);
        duplicates.add(items[i].record);
      }
    }
  }
  return duplicates;
}
