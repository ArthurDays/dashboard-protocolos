/**
 * Google Apps Script — Backend do Painel de Protocolos
 *
 * Este script lê TODAS as abas (meses) da planilha "Caderno de Entrada 2026"
 * e consolida todas as linhas em um único JSON retornado para o dashboard.
 */

// Cada aba escreve os cabeçalhos do seu jeito ("PROTOCOLIZAÇÃO\nE-MAIL / BALCÃO…", "UNIDADE DE DESTINO"…).
// Só estas colunas saem, sempre com o mesmo nome; OBSERVAÇÃO e o resto ficam na planilha.
const HEADER_RULES = [
  ['DATA', (h) => h.startsWith('DATA')],
  ['MEIO DE PROTOCOLIZAÇÃO', (h) => h.startsWith('PROTOCOLIZACAO') || h.startsWith('MEIO DE PROTOCOLIZACAO') || h.startsWith('CANAL')],
  ['Nº E-PROTOCOLO', (h) => h.includes('E-PROTOCOLO')],
  ['TIPO DE DOCUMENTO', (h) => h.startsWith('TIPO')],
  ['INTERESSADO', (h) => h.startsWith('INTERESSADO') || h.startsWith('REQUERENTE')],
  ['ASSUNTO', (h) => h.startsWith('ASSUNTO')],
  ['Nº PROCESSO', (h) => h.includes('PROCESSO')],
  ['UNIDADE', (h) => h.startsWith('UNIDADE') || h.startsWith('SETOR')],
  ['STATUS', (h) => h.startsWith('STATUS') || h.startsWith('SITUACAO')],
  ['PRIORIDADE', (h) => h.startsWith('PRIORIDADE')],
];
const EXPORTED_HEADERS = HEADER_RULES.map(([name]) => name);

function normalizeHeader(header) {
  return String(header).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
}

// Devolve, para cada coluna da aba, o nome padrão dela (ou null, se a coluna não sai).
function mapColumns(sourceHeaders) {
  const used = new Set();
  const columns = sourceHeaders.map((header) => {
    const normalized = normalizeHeader(header);
    const rule = HEADER_RULES.find(([name, test]) => !used.has(name) && normalized && test(normalized));
    if (!rule) return null;
    used.add(rule[0]);
    return rule[0];
  });
  // Coluna A é sempre a data no modelo do caderno, mesmo quando o cabeçalho foi apagado ou digitado errado.
  if (!used.has('DATA') && columns[0] === null) columns[0] = 'DATA';
  return columns;
}

function formatCell(value) {
  if (value instanceof Date) {
    const d = String(value.getDate()).padStart(2, '0');
    const m = String(value.getMonth() + 1).padStart(2, '0');
    return `${d}/${m}/${value.getFullYear()}`;
  }
  const text = value !== null && value !== undefined ? String(value).trim() : '';
  // "---", "-" e "—" marcam campo vazio na planilha.
  return /^[-–—.\s]*$/.test(text) ? '' : text;
}

// Converte os valores de uma aba (primeira linha = cabeçalho) nas linhas do JSON.
function buildRows(sheetName, data) {
  if (data.length <= 1) return [];
  const columns = mapColumns(data[0]);
  const rows = [];
  for (let i = 1; i < data.length; i++) {
    const obj = { _aba: sheetName, Mes_Origem: sheetName.trim().toUpperCase() };
    let hasAnyValue = false;
    columns.forEach((name, index) => {
      if (!name) return;
      const value = formatCell(data[i][index]);
      obj[name] = value;
      // Linha com só a data preenchida é linha reservada do caderno, não protocolo.
      if (value && name !== 'DATA') hasAnyValue = true;
    });
    if (hasAnyValue) rows.push(obj);
  }
  return rows;
}

function doGet(e) {
  try {
    const sheets = SpreadsheetApp.getActiveSpreadsheet().getSheets();
    const allRows = [];
    sheets.forEach((sheet) => {
      // Ignora abas ocultas ou de resumo/instruções se houver
      if (sheet.isSheetHidden()) return;
      allRows.push(...buildRows(sheet.getName(), sheet.getDataRange().getValues()));
    });

    return createJsonResponse({
      error: false,
      headers: EXPORTED_HEADERS,
      rows: allRows,
      timestamp: new Date().toISOString(),
      totalRows: allRows.length,
      totalAbas: sheets.length,
    });
  } catch (err) {
    return createJsonResponse({
      error: true,
      message: err.message,
      headers: [],
      rows: [],
      timestamp: new Date().toISOString(),
    });
  }
}

function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
