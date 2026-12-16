/**
 * Gerador de sitemap.xml (com suporte automático a sitemap-index acima de 50.000 URLs)
 * e robots.txt (com proteção automática contra indexação em ambientes de preview).
 */

const MAX_URLS_PER_SITEMAP = 50000;

/**
 * Escapa caracteres especiais para XML.
 * @param {string} value
 * @returns {string}
 */
function escapeXml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Normaliza uma data para o formato ISO 8601 YYYY-MM-DD.
 * @param {string | Date | undefined} value
 * @param {string} fallbackDate
 * @returns {string}
 */
function toIsoDate(value, fallbackDate) {
  if (!value) return fallbackDate;
  const parsed = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(parsed.getTime())) return fallbackDate;
  return parsed.toISOString().slice(0, 10);
}

/**
 * Calcula a prioridade SEO por pilar de conteúdo.
 * @param {string} pillar
 * @returns {string}
 */
function getPagePriority(pillar) {
  switch (pillar) {
    case 'resena-bonos':
    case 'pagos':
      return '0.8';
    case 'app':
      return '0.7';
    case 'institucional':
      return '0.3';
    default:
      return '0.5';
  }
}

/**
 * Monta a lista de entradas do sitemap (Home + páginas com noindex=false).
 * Exclui automaticamente páginas noindex, /admin/, /go/* e 404.html.
 * @param {{ siteUrl: string, home: object, pages: object[], buildDate: string, locale?: string }} params
 * @returns {Array<{ loc: string, lastmod: string, priority: string, hreflang: string }>}
 */
export function buildSitemapEntries({ siteUrl, home, pages, buildDate, locale = 'es-MX' }) {
  const baseUrl = siteUrl.replace(/\/+$/, '');
  const entries = [];

  // 1. Página inicial (prioridade 1.0, sempre com barra final)
  entries.push({
    loc: `${baseUrl}/`,
    lastmod: toIsoDate(home?.updated_at, buildDate),
    priority: '1.0',
    hreflang: locale,
  });

  // 2. Páginas internas indexáveis
  const indexablePages = [...pages]
    .filter((page) => !page.noindex)
    .sort((a, b) => a.slug.localeCompare(b.slug));

  for (const page of indexablePages) {
    entries.push({
      loc: `${baseUrl}/${page.slug}/`,
      lastmod: toIsoDate(page.updated_at || page.published_at, buildDate),
      priority: getPagePriority(page.pillar),
      hreflang: locale,
    });
  }

  return entries;
}

/**
 * Renderiza o XML de um urlset individual (sem <changefreq>, com xhtml:link hreflang).
 * @param {Array<{ loc: string, lastmod: string, priority: string, hreflang: string }>} entries
 * @returns {string}
 */
function renderUrlSetXml(entries) {
  const urlsXml = entries
    .map((entry) => {
      const safeLoc = escapeXml(entry.loc);
      const safeLang = escapeXml(entry.hreflang);
      return [
        '  <url>',
        `    <loc>${safeLoc}</loc>`,
        `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`,
        `    <priority>${escapeXml(entry.priority)}</priority>`,
        `    <xhtml:link rel="alternate" hreflang="${safeLang}" href="${safeLoc}" />`,
        '  </url>',
      ].join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urlsXml,
    '</urlset>',
    '',
  ].join('\n');
}

/**
 * Gera os arquivos de sitemap.
 * Se houver até 50.000 URLs, gera apenas `sitemap.xml`.
 * Se ultrapassar 50.000 URLs, gera `sitemap.xml` como sitemapindex apontando para `sitemap-1.xml`, `sitemap-2.xml`, etc.
 * @param {{ siteUrl: string, entries: Array<{ loc: string, lastmod: string, priority: string, hreflang: string }>, buildDate: string }} params
 * @returns {Array<{ filename: string, content: string }>}
 */
export function generateSitemapFiles({ siteUrl, entries, buildDate }) {
  const baseUrl = siteUrl.replace(/\/+$/, '');

  if (entries.length <= MAX_URLS_PER_SITEMAP) {
    return [
      {
        filename: 'sitemap.xml',
        content: renderUrlSetXml(entries),
      },
    ];
  }

  // Divisão automática em sitemap-index para sites com mais de 50.000 URLs
  const files = [];
  const indexItems = [];
  const totalChunks = Math.ceil(entries.length / MAX_URLS_PER_SITEMAP);

  for (let i = 0; i < totalChunks; i++) {
    const chunk = entries.slice(i * MAX_URLS_PER_SITEMAP, (i + 1) * MAX_URLS_PER_SITEMAP);
    const chunkName = `sitemap-${i + 1}.xml`;
    files.push({
      filename: chunkName,
      content: renderUrlSetXml(chunk),
    });
    indexItems.push(
      [
        '  <sitemap>',
        `    <loc>${escapeXml(`${baseUrl}/${chunkName}`)}</loc>`,
        `    <lastmod>${escapeXml(buildDate)}</lastmod>`,
        '  </sitemap>',
      ].join('\n')
    );
  }

  const indexXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    indexItems.join('\n'),
    '</sitemapindex>',
    '',
  ].join('\n');

  return [{ filename: 'sitemap.xml', content: indexXml }, ...files];
}

/**
 * Gera o conteúdo do robots.txt.
 * Em ambiente de preview (CF_PAGES_BRANCH diferente de main), bloqueia todo o rastreamento.
 * @param {{ siteUrl: string, isPreview: boolean }} params
 * @returns {string}
 */
export function generateRobotsTxt({ siteUrl, isPreview }) {
  if (isPreview) {
    return [
      '# Ambiente de preview — indexação bloqueada automaticamente',
      'User-agent: *',
      'Disallow: /',
      '',
    ].join('\n');
  }

  const baseUrl = siteUrl.replace(/\/+$/, '');
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /go/',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ].join('\n');
}