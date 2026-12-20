import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateObjectTopN, aggregateTopN } from '../src/utils/chartData.js';
import { compareMonthOrigin, countBusinessDays, filterProtocols } from '../src/utils/filtering.js';

test('filtra protocolos por meio e tipo de documento', () => {
  const records = [
    { canal_entrada: 'E-mail', tipo_documento: 'Ofício', data: '01/08/2026', mes_origem: 'AGOSTO' },
    { canal_entrada: 'Balcão', tipo_documento: 'Ofício', data: '02/08/2026', mes_origem: 'AGOSTO' },
    { canal_entrada: 'E-mail', tipo_documento: 'Requerimento', data: '03/08/2026', mes_origem: 'AGOSTO' },
  ];

  assert.equal(filterProtocols(records, { mes: 'Todos', canal: 'E-mail', tipoDocumento: 'Ofício' }).length, 1);
  assert.equal(filterProtocols(records, { mes: 'Todos', canal: 'Balcão', tipoDocumento: '' }).length, 1);
});

test('mantém as cinco maiores categorias em ordem decrescente', () => {
  const result = aggregateTopN([
    ['A', 1], ['B', 10], ['C', 8], ['D', 7], ['E', 6], ['F', 5], ['G', 2],
  ], 5);

  assert.deepEqual(result.map((item) => item.label), ['B', 'C', 'D', 'E', 'F', 'Outros']);
  assert.equal(result.at(-1).value, 3);
  assert.deepEqual(result.at(-1).items, [{ label: 'G', value: 2 }, { label: 'A', value: 1 }]);
});

test('não cria Outros quando as categorias cabem no limite', () => {
  const result = aggregateObjectTopN({ A: 2, B: 1 });
  assert.deepEqual(result.map((item) => item.label), ['A', 'B']);
  assert.ok(result.every((item) => item.items.length === 0));
});

test('descarta valores nulos ou zerados', () => {
  const result = aggregateTopN([['A', 0], ['B', null], ['C', 3]]);
  assert.deepEqual(result, [{ label: 'C', value: 3, items: [] }]);
});

test('mostra a categoria que sobra em vez de um Outros de um item só', () => {
  const result = aggregateTopN([['A', 5], ['B', 4], ['C', 1]], 2);
  assert.deepEqual(result.map((item) => item.label), ['A', 'B', 'C']);
});

test('ordena meses de origem pelo ano antes do mês', () => {
  const months = ['JANEIRO/2026', 'DEZEMBRO/2025', 'MARÇO/2026', 'FEVEREIRO/2026'];
  assert.deepEqual(months.sort(compareMonthOrigin), ['DEZEMBRO/2025', 'JANEIRO/2026', 'FEVEREIRO/2026', 'MARÇO/2026']);
  assert.deepEqual(['MARÇO', 'JANEIRO'].sort(compareMonthOrigin), ['JANEIRO', 'MARÇO']);
});

test('conta dias úteis do período, sem sábado e domingo', () => {
  assert.equal(countBusinessDays('2026-08-03', '2026-08-09'), 5); // segunda a domingo
  assert.equal(countBusinessDays('2026-08-01', '2026-08-31'), 21);
  assert.equal(countBusinessDays('2026-08-08', '2026-08-08'), 0); // sábado
  assert.equal(countBusinessDays('', '2026-08-08'), 0);
});
