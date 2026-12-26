import test from 'node:test';
import assert from 'node:assert/strict';
import { monthRange } from '../src/utils/filtering.js';

const ROW = { DATA: '05/11/2026', 'MEIO DE PROTOCOLIZAÇÃO': 'E-PROTOCOLO', 'TIPO DE DOCUMENTO': 'Ofício nº 1', INTERESSADO: 'Fulano', UNIDADE: 'UNIDADE A', 'Nº E-PROTOCOLO': '', 'Nº PROCESSO': '' };

async function loadWith(rows) {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  // O painel publicado lê pelo google.script.run do Apps Script.
  const run = { withSuccessHandler: (ok) => ({ withFailureHandler: () => ({ getDashboardData: () => ok({ error: false, rows, timestamp: '2026-11-05T12:00:00Z' }) }) }) };
  globalThis.google = { script: { run } };
  const { fetchSheetData } = await import('../src/services/sheetsService.js');
  return fetchSheetData();
}

test('reads through google.script.run and moves an e-protocolo number typed in the type column', async () => {
  const result = await loadWith([ROW, { ...ROW, 'TIPO DE DOCUMENTO': '12345678/2026' }]);
  assert.equal(result.source, 'live');
  const [a, b] = result.records;
  assert.equal(a.tipo_documento, 'Ofício');
  assert.equal(b.tipo_documento, 'Não especificado');
  assert.equal(b.numero_eprotocolo, '12345678/2026');
});

test('cache mantém as datas utilizáveis e avisa o dia da última leitura', async () => {
  await loadWith([ROW, { ...ROW, DATA: '20/11/2026', Mes_Origem: 'NOVEMBRO' }]);
  globalThis.google.script.run = { withSuccessHandler: () => ({ withFailureHandler: (fail) => ({ getDashboardData: () => fail(new Error('fora do ar')) }) }) };
  const { fetchSheetData } = await import('../src/services/sheetsService.js');
  const { records, source, error } = await fetchSheetData();
  assert.equal(source, 'cache');
  assert.deepEqual(monthRange('NOVEMBRO', records), { dateStart: '2026-11-01', dateEnd: '2026-11-30' });
  assert.ok(records[0]._parsedDate - records[1]._parsedDate > 0);
  assert.match(error.message, /\d{2}\/\d{2}\/\d{4}/);
});
