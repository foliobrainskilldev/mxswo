/**
 * Funções obrigatórias de escape de HTML, atributos e JSON-LD.
 * Todos os templates devem passar dados editoriais por estas funções antes de interpolar no HTML.
 */

/**
 * Escapa caracteres especiais para texto HTML seguro.
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Alias semântico para valores de atributos HTML (usa o mesmo escape estrito).
 * @param {unknown} value
 * @returns {string}
 */
export function escapeAttr(value) {
  return escapeHtml(value);
}

/**
 * Serializa um objeto para inserção segura dentro de `<script type="application/ld+json">`.
 * Escapa `<`, `>`, `&` e separadores de linha Unicode para evitar encerramento prematuro da tag.
 * @param {object} data
 * @returns {string}
 */
export function safeJsonLd(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * Formata uma data ISO (YYYY-MM-DD) em espanhol mexicano legível (ex.: "15 de marzo de 2025").
 * @param {string | Date | undefined} value
 * @returns {string}
 */
export function formatDateEsMx(value) {
  if (!value) return '';
  const str = value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!match) return escapeHtml(value);

  const months = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];

  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = months[monthIdx];

  if (!monthName) return escapeHtml(str);
  return `${day} de ${monthName} de ${year}`;
}

/**
 * Normaliza uma URL relativa para absoluta usando a base do site.
 * @param {string} pathOrUrl
 * @param {string} siteUrl
 * @returns {string}
 */
export function toAbsoluteUrl(pathOrUrl, siteUrl) {
  if (!pathOrUrl) return siteUrl;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const base = siteUrl.replace(/\/+$/, '');
  const cleanPath = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${cleanPath}`;
}