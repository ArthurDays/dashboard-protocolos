import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_FILTERS, buildVolumeSeries, compareMonthOrigin, effectivePeriod, filterProtocols, filtersFromSearch, filtersToSearch, findPossibleDuplicates, previousPeriod,
} from '../src/utils/filtering.js';

const day = (key, extra = {}) => ({ _parsedDate: new Date(`${key}T12:00:00`), ...extra });

test('filtra por unidade', () => {
  const records = [day('2026-08-03', { unidade: 'SEMAD' }), day('2026-08-04', { unidade: 'SUOP' })];
  assert.equal(filterProtocols(records, { ...EMPTY_FILTERS, unidade: 'SUOP' }).length, 1);
});

test('leva os filtros ao endereço e traz de volta', () => {
  const filters = { ...EMPTY_FILTERS, mes: 'MARÇO/2026', dateStart: '2026-03-01', dateEnd: '2026-03-31', unidade: 'SEMAD' };
  const search = filtersToSearch(filters);
  assert.equal(search, '?mes=MAR%C3%87O%2F2026&de=2026-03-01&ate=2026-03-31&unidade=SEMAD');
  assert.deepEqual(filtersFromSearch(search), filters);
  assert.equal(filtersToSearch(EMPTY_FILTERS), '');
});

test('ignora datas mal formadas no endereço', () => {
  assert.equal(filtersFromSearch('?de=31/03/2026&ate=2026-03-31').dateStart, '');
});

test('período anterior tem o mesmo tamanho e termina na véspera', () => {
  assert.deepEqual(previousPeriod('2026-03-01', '2026-03-31'), { start: '2026-01-29', end: '2026-02-28' });
  assert.equal(previousPeriod('', '2026-03-31'), null);
});

test('mês em andamento conta só até hoje; mês encerrado fica inteiro', () => {
  const december = { dateStart: '2026-12-01', dateEnd: '2026-12-31' };
  assert.deepEqual(effectivePeriod(december, ['2026-12-01', '2026-12-22'], '2026-12-26'), { start: '2026-12-01', end: '2026-12-26' });
  assert.deepEqual(effectivePeriod(december, ['2026-12-01'], '2027-01-10'), { start: '2026-12-01', end: '2026-12-31' });
  // Registro com data futura continua dentro do período, para o gráfico bater com o total.
  assert.equal(effectivePeriod(december, ['2026-12-01', '2026-12-29'], '2026-12-26').end, '2026-12-29');
  assert.deepEqual(effectivePeriod(EMPTY_FILTERS, ['2026-08-03', '2026-08-05'], '2026-12-26'), { start: '2026-08-03', end: '2026-08-05' });
});

test('abas do ano seguinte ficam depois das abas sem ano', () => {
  assert.deepEqual(['JANEIRO/2027', 'DEZEMBRO', 'JANEIRO'].sort(compareMonthOrigin), ['JANEIRO', 'DEZEMBRO', 'JANEIRO/2027']);
});

test('conta volume por dia e alinha o período anterior', () => {
  const series = buildVolumeSeries(
    [day('2026-08-03'), day('2026-08-03'), day('2026-08-05')],
    [day('2026-07-31'), day('2026-08-01')],
    '2026-08-03', '2026-08-05',
  );
  assert.deepEqual(series.labels, ['2026-08-03', '2026-08-04', '2026-08-05']);
  assert.deepEqual(series.current, [2, 0, 1]);
  assert.deepEqual(series.previous, [1, 1, 0]); // 31/07 a 02/08
  assert.equal(series.step, 1);
});

test('agrupa em semanas quando o período passa de 62 dias', () => {
  const series = buildVolumeSeries([day('2026-01-01'), day('2026-01-08')], [], '2026-01-01', '2026-03-31');
  assert.equal(series.step, 7);
  assert.equal(series.labels.length, 13);
  assert.deepEqual(series.current.slice(0, 2), [1, 1]);
});

test('aponta possíveis duplicidades pelo mesmo nº de processo ou de e-protocolo', () => {
  const a = day('2026-08-03', { numero_processo: '00090-00012345/2026-11' });
  const b = day('2026-09-07', { numero_processo: ' 00090-00012345/2026-11' });
  const c = day('2026-08-03', { numero_processo: '00090-00099999/2026-11', numero_eprotocolo: '4821' });
  const d = day('2026-08-04', { numero_eprotocolo: '4821' });
  const e = day('2026-08-04', { numero_processo: '---', numero_eprotocolo: 'S/N' });
  const f = day('2026-08-05', { numero_processo: '---', numero_eprotocolo: 'S/N' });
  const result = findPossibleDuplicates([a, b, c, d, e, f]);
  assert.deepEqual(new Set(result), new Set([a, b, c, d]));
});
