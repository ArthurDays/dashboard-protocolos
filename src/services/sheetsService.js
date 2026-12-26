/**
 * Serviço de integração com Google Sheets via Google Apps Script Web App.
 *
 * Responsável por:
 * - Fetch de dados (real ou mock)
 * - Cache em LocalStorage com fallback
 * - Validação de cabeçalhos da planilha
 * - Parse de datas (DD/MM/AAAA e Date string)
 */

import { MOCK_RESPONSE } from './mockData.js';
import { validateProtocolPayload } from './protocolContract.js';

// ---------- Configuration ----------

// `?.`: fora do Vite (testes no Node) não há import.meta.env.
const SHEETS_URL = import.meta.env?.VITE_SHEETS_URL || '';
const API_URL = import.meta.env?.VITE_PROTOCOLS_API_URL || '';
const DATA_URL = API_URL || SHEETS_URL;
// Publicado no Apps Script (HtmlService), o painel lê a planilha por google.script.run, sem URL.
const gasRun = () => globalThis.google?.script?.run;

function loadPayload() {
  const run = gasRun();
  if (run) {
    return new Promise((resolve, reject) => {
      run.withSuccessHandler(resolve).withFailureHandler(reject).getDashboardData();
    });
  }
  return fetch(DATA_URL).then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    return response.json();
  });
}
const CACHE_KEY = 'dashboard_protocolos_cache';

/**
 * Mapeamento flexível de colunas para aceitar os nomes exatos da planilha real:
 * - DATA
 * - PROTOCOLIZAÇÃO\nE-MAIL / BALCÃO / E-PROTOCOLO (ou MEIO DE PROTOCOLIZAÇÃO)
 * - NÚMERO DO\nE-PROTOCOLO (ou Nº E-PROTOCOLO)
 * - TIPO DE DOCUMENTO
 * - INTERESSADO
 * - ASSUNTO
 * - NÚMERO DE PROCESSO (ou Nº PROCESSO)
 * - UNIDADE DE DESTINO (ou UNIDADE)
 */

function findMatchingColumn(rowObj, candidates) {
  const keys = Object.keys(rowObj);
  for (const candidate of candidates) {
    // Exact match
    if (keys.includes(candidate)) return candidate;
    // Case/whitespace insensitive match
    const normalizedCandidate = candidate.replace(/\s+/g, ' ').toLowerCase();
    const found = keys.find((k) => k.replace(/\s+/g, ' ').toLowerCase() === normalizedCandidate);
    if (found) return found;
  }
  return null;
}

const REQUIRED_COLUMNS = {
  date: ['DATA', 'Data', 'data'],
  channel: ['PROTOCOLIZAÇÃO\nE-MAIL / BALCÃO / E-PROTOCOLO', 'MEIO DE PROTOCOLIZAÇÃO', 'PROTOCOLIZAÇÃO', 'CANAL', 'canal_entrada'],
  type: ['TIPO DE DOCUMENTO', 'TIPO', 'tipo_documento'],
  interested: ['INTERESSADO', 'REQUERENTE', 'interessado'],
  unit: ['UNIDADE DE DESTINO', 'UNIDADE', 'SETOR', 'unidade'],
};

// ---------- Date Helpers ----------

/**
 * Converte string de data (DD/MM/AAAA ou Date string do JS) em Date object.
 * Retorna null se a data for inválida.
 */
// Data digitada errada (ex.: célula com 6686440, que vira o ano 20206) é tratada como inválida.
const isPlausible = (date) => date.getFullYear() >= 2000 && date.getFullYear() <= new Date().getFullYear() + 1;

export function parseDate(value) {
  if (!value) return null;

  // Se já for Date object
  if (value instanceof Date && !isNaN(value.getTime())) return isPlausible(value) ? value : null;

  const str = String(value).trim();
  if (!str) return null;

  // Formato DD/MM/AAAA (o ano tem exatamente 4 dígitos)
  const ddmmPattern = /^(\d{1,2})\/(\d{1,2})\/(\d+)(?!\d)/;
  const match = str.match(ddmmPattern);
  if (match) {
    const [, d, m, y] = match.map(Number);
    const date = new Date(y, m - 1, d);
    const valid = date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
    return valid && isPlausible(date) ? date : null;
  }

  // Tenta parse nativo do JS (ex: "Mon Jan 05 2026 05:00:00 GMT-0300")
  const nativeParsed = new Date(str);
  if (!isNaN(nativeParsed.getTime()) && isPlausible(nativeParsed)) return nativeParsed;

  return null;
}

/**
 * Formata Date para DD/MM/AAAA.
 */
export function formatDate(date) {
  if (!date) return '';
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

// ---------- Cache ----------

function saveToCache(data) {
  try {
    const payload = {
      data,
      cachedAt: new Date().toISOString(),
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch (e) {
    console.warn('[Cache] Falha ao salvar no LocalStorage:', e);
  }
}

function loadFromCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const cached = JSON.parse(raw);
    // O JSON guarda a data como texto; filtros e ordenação precisam de Date.
    cached.data.records = cached.data.records.map((record) => ({ ...record, _parsedDate: new Date(record._parsedDate) }));
    return cached;
  } catch (e) {
    console.warn('[Cache] Falha ao ler do LocalStorage:', e);
    return null;
  }
}

export function getLastCacheTime() {
  const cached = loadFromCache();
  return cached?.cachedAt || null;
}

// ---------- Data Processing ----------

/**
 * Normaliza os nomes dos tipos de documento (ex: "Ofício nº 640/2025" -> "Ofício")
 */
function normalizeTipoDocumento(tipoStr) {
  if (!tipoStr) return 'Não especificado';
  const clean = String(tipoStr).trim();
  const lower = clean.toLowerCase();

  if (lower.includes('ofício') || lower.includes('oficio')) return 'Ofício';
  if (/fichas? de cadastro/.test(lower)) return 'Ficha de Cadastro';
  if (lower.includes('abaixo-assinado') || lower.includes('abaixo assinado')) return 'Abaixo-assinado';
  if (lower.includes('requerimento')) return 'Requerimento';
  if (lower.includes('memorando')) return 'Memorando';
  if (lower.includes('certidão') || lower.includes('certidao')) return 'Certidão';
  // "ci" como palavra: antes, "Solicitação" e "Decisão" caíam aqui.
  if (lower.includes('comunicação interna') || lower.includes('comunicacao interna') || /\bci\b/.test(lower)) return 'Comunicação Interna';
  if (lower.includes('declaração') || lower.includes('declaracao')) return 'Declaração';

  // Se não bater com padrão: o nome antes do número ("Carta nº 12" -> "Carta"), em até duas palavras,
  // três quando a segunda é "de" ("Nota de auditoria"), com a primeira letra maiúscula.
  const parts = clean.split(/\s+(?=n[º°o.]|s\/n|\d)/i)[0].split(/\s+/);
  const size = /^d[aeo]s?$/i.test(parts[1] || '') ? 3 : 2;
  const words = parts.slice(0, size).join(' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Normaliza o canal de entrada
 */
function normalizeCanal(canalStr) {
  if (!canalStr) return 'Não informado';
  const clean = String(canalStr).trim();
  // Sem acento e sem espaço: "E- PROTOCOLO", "FÍSICO" e "FISICO" caem no mesmo canal.
  const key = clean.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').toLowerCase();

  if (key.includes('e-mail') || key.includes('email')) return 'E-mail';
  if (key.includes('balcao')) return 'Balcão';
  if (key.includes('e-protocolo') || key.includes('eprotocolo')) return 'E-protocolo';
  if (key.includes('barramento')) return 'Barramento';
  if (key === 'sei') return 'SEI';
  if (key.includes('fisico') || key === 'fisio') return 'Físico';

  return clean;
}

/**
 * Normaliza a unidade de destino
 */
function normalizeUnidade(unidadeStr) {
  if (!unidadeStr) return 'Não informado';
  // "ASSAD/SUOP", "ASSAD / SUOP" e quebras de linha viram o mesmo texto.
  const clean = String(unidadeStr).replace(/\s*\/\s*/g, ' / ').replace(/\s+/g, ' ').trim().toUpperCase();
  return clean || 'Não informado';
}

const MONTH_NAMES_PT_BR = [
  'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
  'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO',
];

function normalizeOrigin(row, parsedDate) {
  const explicitOrigin = row.Mes_Origem || row.mes_origem || row.sourceMonth || row._aba;
  if (explicitOrigin) return String(explicitOrigin).trim().toUpperCase();
  if (parsedDate) return MONTH_NAMES_PT_BR[parsedDate.getMonth()];
  return 'NÃO INFORMADO';
}

/**
 * Processa as linhas brutas, extraindo colunas por candidatos e normalizando datas.
 */
function processRows(rows) {
  if (!rows || rows.length === 0) return [];

  const sample = rows[0] || {};

  // Descobre nomes exatos das colunas
  const dateCol = findMatchingColumn(sample, REQUIRED_COLUMNS.date);
  const canalCol = findMatchingColumn(sample, REQUIRED_COLUMNS.channel);
  const eprotocoloCol = findMatchingColumn(sample, [
    'NÚMERO DO\nE-PROTOCOLO',
    'Nº E-PROTOCOLO',
    'E-PROTOCOLO',
    'numero_eprotocolo',
  ]);
  const tipoCol = findMatchingColumn(sample, REQUIRED_COLUMNS.type);
  const interessadoCol = findMatchingColumn(sample, REQUIRED_COLUMNS.interested);
  const assuntoCol = findMatchingColumn(sample, ['ASSUNTO', 'assunto']);
  const processoCol = findMatchingColumn(sample, ['NÚMERO DE PROCESSO', 'Nº PROCESSO', 'numero_processo', 'process_number']);
  const unidadeCol = findMatchingColumn(sample, REQUIRED_COLUMNS.unit);

  const missing = Object.entries({ dateCol, canalCol, tipoCol, interessadoCol, unidadeCol })
    .filter(([, value]) => !value)
    .map(([key]) => key.replace('Col', ''));
  if (missing.length) {
    const error = new Error(`Colunas obrigatórias ausentes: ${missing.join(', ')}`);
    error.type = 'structure';
    error.column = missing.join(', ');
    throw error;
  }

  const processed = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rawDate = row[dateCol];
    const parsedDate = parseDate(rawDate);

    if (!parsedDate) {
      if (rawDate !== '' && rawDate !== null && rawDate !== undefined) {
        console.warn(`[Data] Linha ${i + 2} ignorada: data inválida "${rawDate}"`, row);
      }
      continue;
    }

    const rawCanal = row[canalCol] || '';
    const rawTipo = row[tipoCol] || '';
    // Às vezes o nº do e-protocolo foi digitado na coluna do tipo: vai para o campo certo.
    const tipoIsNumber = /^[\d\s./-]+$/.test(String(rawTipo).trim());
    const rawUnidade = row[unidadeCol] || '';

    const origin = normalizeOrigin(row, parsedDate);
    processed.push({
      data: formatDate(parsedDate),
      _parsedDate: parsedDate,
      canal_entrada: normalizeCanal(rawCanal),
      canal_raw: rawCanal,
      numero_eprotocolo: row[eprotocoloCol] || (tipoIsNumber ? String(rawTipo).trim() : ''),
      tipo_documento: tipoIsNumber ? 'Não especificado' : normalizeTipoDocumento(rawTipo),
      tipo_raw: rawTipo,
      interessado: row[interessadoCol] || 'Não informado',
      assunto: row[assuntoCol] || '',
      numero_processo: row[processoCol] || '',
      unidade: normalizeUnidade(rawUnidade),
      unidade_raw: rawUnidade,
      mes_origem: origin,
    });
  }

  // Ordena por data descendente
  processed.sort((a, b) => b._parsedDate - a._parsedDate);
  return processed;
}

// ---------- Fetch V2 - Simples ----------

/**
 * Busca os dados brutos de todas as abas da planilha.
 * A resposta já vem em um formato unificado do Google Apps Script,
 * incluindo o campo 'Mes_Origem'.
 * @returns {Promise<Array>} Uma promessa que resolve para o array de linhas (protocolos).
 */
export async function buscarDadosPlanilha() {
  const URL_PLANILHA_UNIFICADA = DATA_URL;

  if (!URL_PLANILHA_UNIFICADA) {
    console.warn(
      'A URL do Google Apps Script não foi definida. Usando dados de mock.',
      'Por favor, defina a constante URL_PLANILHA_UNIFICADA em src/services/api.js'
    );
    // Simula um retorno com a estrutura esperada e o novo campo
    const mockDataWithOrigin = MOCK_RESPONSE.rows.map((row, index) => ({
      ...row,
      // Adiciona Mes_Origem simulado para fins de desenvolvimento
      Mes_Origem: index % 2 === 0 ? 'Janeiro/2026' : 'Fevereiro/2026',
    }));
    return mockDataWithOrigin;
  }

  try {
    const response = await fetch(URL_PLANILHA_UNIFICADA);
    if (!response.ok) {
      throw new Error(`Erro na requisição: ${response.statusText}`);
    }
    const data = await response.json();
    // O backend já retorna o array de objetos diretamente em `data.rows`
    return data.rows || [];
  } catch (error) {
    console.error('Falha ao buscar dados da planilha:', error);
    // Em caso de erro, retorna um array vazio para não quebrar a UI
    return [];
  }
}

// ---------- Fetch ----------

/**
 * Busca os dados da planilha (ou mock).
 */
export async function fetchSheetData() {
  if (!DATA_URL && !gasRun()) {
    const { rows, timestamp } = MOCK_RESPONSE;
    const records = processRows(rows.map((row, index) => ({
      ...row,
      Mes_Origem: index % 2 === 0 ? 'JANEIRO' : 'FEVEREIRO',
    })));
    saveToCache({ records, timestamp });
    return { records, timestamp, source: 'mock', error: null };
  }

  try {
    const json = await loadPayload();
    if (json?.error) throw new Error(json.message || 'A planilha devolveu um erro.');
    const rows = validateProtocolPayload(json);
    const { timestamp } = json;

    if (!rows || rows.length === 0) {
      return {
        records: [],
        timestamp: timestamp || new Date().toISOString(),
        source: 'live',
        error: null,
      };
    }

    const records = processRows(rows);
    saveToCache({ records, timestamp: timestamp || new Date().toISOString() });

    return {
      records,
      timestamp: timestamp || new Date().toISOString(),
      source: 'live',
      error: null,
    };
  } catch (err) {
    console.error('[Fetch] Falha ao buscar dados:', err);

    if (err.type === 'structure') {
      return {
        records: [],
        timestamp: null,
        source: 'live',
        error: { type: 'structure', column: err.column, message: err.message },
      };
    }

    // EC01: Fallback para cache
    const cached = loadFromCache();
    if (cached) {
      return {
        records: cached.data.records,
        timestamp: cached.cachedAt,
        source: 'cache',
        error: {
          type: 'network',
          message: `Falha de conexão. Exibindo dados desatualizados da última leitura, em ${new Date(cached.cachedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.`,
        },
      };
    }

    return {
      records: [],
      timestamp: null,
      source: 'cache',
      error: {
        type: 'network',
        message: 'Falha de conexão e nenhum cache disponível. Verifique sua conexão e tente novamente.',
      },
    };
  }
}
