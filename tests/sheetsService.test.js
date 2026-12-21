import test from 'node:test';
import assert from 'node:assert/strict';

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
