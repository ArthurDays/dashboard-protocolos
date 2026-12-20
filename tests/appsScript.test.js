import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Roda o Code.gs de verdade, sem o Google: só as funções puras são usadas aqui.
const context = { Date }; // o mesmo Date do teste, para o `instanceof Date` do script valer
vm.runInNewContext(readFileSync(new URL('../google-apps-script/Code.gs', import.meta.url), 'utf8'), context);
const { buildRows } = context;

const HEADERS = ['DATA', 'PROTOCOLIZAÇÃO\nE-MAIL / BALCÃO / E-PROTOCOLO', 'NÚMERO DO\nE-PROTOCOLO', 'TIPO DE DOCUMENTO', 'INTERESSADO', 'ASSUNTO', 'NÚMERO DE PROCESSO', 'UNIDADE DE DESTINO', 'OBSERVAÇÃO'];
const ROW = [new Date(2026, 0, 5), 'E-MAIL', '123', 'Ofício', 'Fulano', 'Pedido', '456', 'ASSAD', 'nota interna'];

test('cabeçalhos da planilha real saem com os nomes padrão e sem OBSERVAÇÃO', () => {
  const [row] = buildRows('JANEIRO', [HEADERS, ROW]);
  assert.deepEqual({ ...row }, {
    _aba: 'JANEIRO', Mes_Origem: 'JANEIRO', DATA: '05/01/2026', 'MEIO DE PROTOCOLIZAÇÃO': 'E-MAIL',
    'Nº E-PROTOCOLO': '123', 'TIPO DE DOCUMENTO': 'Ofício', INTERESSADO: 'Fulano', ASSUNTO: 'Pedido',
    'Nº PROCESSO': '456', UNIDADE: 'ASSAD',
  });
});

test('coluna A vira DATA quando o cabeçalho foi apagado ou digitado errado', () => {
  for (const header of ['N', '']) {
    const [row] = buildRows('FEVEREIRO', [[header, ...HEADERS.slice(1)], ROW]);
    assert.equal(row.DATA, '05/01/2026');
  }
});

test('outro texto no cabeçalho do canal e linhas vazias', () => {
  const headers = ['DATA', 'PROTOCOLIZAÇÃO\nE-MAIL / FÍSICO / BARRAMENTO / E-PROTOCOLO', ...HEADERS.slice(2)];
  const reserved = [new Date(2026, 11, 21), '', '---', '', '', '', '', '', ''];
  const rows = buildRows('NOVEMBRO', [headers, ROW, ['', '', '', '', '', '', '', '', ''], reserved]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]['MEIO DE PROTOCOLIZAÇÃO'], 'E-MAIL');
});
