/**
 * Layout HTML5 base para todas as páginas do site.
 * Inclui SEO técnico completo (canonical, hreflang es-MX, OG, Twitter, JSON-LD),
 * CSS crítico inline, asset CSS/JS com hash, banner +18/cookies não bloqueante
 * e CTA fixo no mobile para a marca #1.
 */

import { escapeHtml, escapeAttr, toAbsoluteUrl } from './escape.js';
import { renderHeader } from './header.js';
import { renderFooter } from './footer.js';

/**
 * Renderiza o banner inferior de aviso +18 / cookies (não bloqueante para SEO/crawlers).
 * @param {object} site
 * @returns {string}
 */
function renderNoticeBanner(site) {
  return `
<aside class="notice-banner" data-notice-banner role="region" aria-label="Aviso de mayoría de edad y cookies" hidden>
  <div class="container notice-banner__inner">
    <p class="notice-banner__text">
      <strong class="age-pill">+18</strong>
      ${escapeHtml(site.age_notice_text)}
      Este sitio utiliza almacenamiento local esencial para recordar tus preferencias. Consulta nuestra
      <a href="/politica-de-privacidad/">Política de Privacidad</a> y la guía de
      <a href="/juego-responsable/">Juego Responsable</a>.
    </p>
    <button type="button" class="btn btn--secondary btn--sm" data-notice-dismiss>
      Entendido
    </button>
  </div>
</aside>`;
}

/**
 * Renderiza o CTA fixo no mobile para a marca #1 (ativado por JS ao passar da tabela comparativa).
 * @param {object | undefined} topBrand
 * @returns {string}
 */
function renderStickyMobileCta(topBrand) {
  if (!topBrand) return '';

  const href = topBrand.is_affiliate ? `/go/${encodeURIComponent(topBrand.slug)}` : topBrand.direct_url;
  const rel = topBrand.is_affiliate ? 'sponsored nofollow noopener' : 'noopener noreferrer';

  return `
<div class="sticky-cta" data-sticky-cta aria-hidden="true">
  <div class="sticky-cta__inner">
    <div class="sticky-cta__info">
      <span class="sticky-cta__badge">#1 · Nuestra elección</span>
      <strong class="sticky-cta__name">${escapeHtml(topBrand.name)}</strong>
      <span class="sticky-cta__bonus">${escapeHtml(topBrand.bonus_headline)}</span>
    </div>
    <a
      class="btn btn--primary btn--sm sticky-cta__btn"
      href="${escapeAttr(href)}"
      target="_blank"
      rel="${escapeAttr(rel)}"
      data-track="cta_sticky_mobile"
      data-brand="${escapeAttr(topBrand.slug)}"
    >
      Visitar ${escapeHtml(topBrand.name)}
    </a>
  </div>
</div>`;
}

/**
 * Renderiza o script opcional do Cloudflare Web Analytics se configurado no CMS.
 * @param {string | undefined} token
 * @returns {string}
 */
function renderCloudflareAnalytics(token) {
  if (!token || !String(token).trim()) return '';
  const beaconJson = JSON.stringify({ token: String(token).trim() });
  return `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon="${escapeAttr(beaconJson)}"></script>`;
}

/**
 * Renderiza o documento HTML completo.
 * @param {{
 *   site: object,
 *   navigation: object,
 *   brands: object[],
 *   pages: object[],
 *   assets: { criticalCss: string, cssPublicPath: string, jsPublicPath: string },
 *   metaTitle: string,
 *   metaDescription: string,
 *   canonicalPath?: string,
 *   ogType?: string,
 *   ogImage?: string,
 *   noindex?: boolean,
 *   isNotFound?: boolean,
 *   currentPath: string,
 *   schemaHtml?: string,
 *   showStickyCta?: boolean,
 *   content: string
 * }} params
 * @returns {string}
 */
export function renderLayout({
  site,
  navigation,
  brands,
  pages,
  assets,
  metaTitle,
  metaDescription,
  canonicalPath,
  ogType = 'website',
  ogImage,
  noindex = false,
  isNotFound = false,
  currentPath,
  schemaHtml = '',
  showStickyCta = true,
  content,
}) {
  const locale = site.locale || 'es-MX';
  const baseUrl = site.site_url.replace(/\/+$/, '');
  const canonicalUrl = canonicalPath ? `${baseUrl}${canonicalPath}` : '';
  const resolvedOgImage = toAbsoluteUrl(ogImage || site.og_default_image || '/images/og-default.svg', baseUrl);
  const faviconHref = site.favicon || '/images/favicon.svg';
  const topBrand = Array.isArray(brands) ? brands.find((b) => Number(b.rank) === 1) : null;

  const robotsMeta = noindex
    ? '<meta name="robots" content="noindex, follow" />'
    : '<meta name="robots" content="index, follow, max-image-preview:large" />';

  const canonicalTags =
    !isNotFound && canonicalUrl
      ? `
    <link rel="canonical" href="${escapeAttr(canonicalUrl)}" />
    <link rel="alternate" hreflang="${escapeAttr(locale)}" href="${escapeAttr(canonicalUrl)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeAttr(canonicalUrl)}" />`
      : '';

  return `<!doctype html>
<html lang="${escapeAttr(locale)}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(metaTitle)}</title>
    <meta name="description" content="${escapeAttr(metaDescription)}" />
    ${robotsMeta}${canonicalTags}
    <link rel="icon" href="${escapeAttr(faviconHref)}" type="image/svg+xml" />
    <meta name="theme-color" content="#0f2942" />

    <!-- Open Graph -->
    <meta property="og:type" content="${escapeAttr(ogType)}" />
    <meta property="og:locale" content="${escapeAttr(locale.replace('-', '_'))}" />
    <meta property="og:site_name" content="${escapeAttr(site.site_name)}" />
    <meta property="og:title" content="${escapeAttr(metaTitle)}" />
    <meta property="og:description" content="${escapeAttr(metaDescription)}" />
    ${canonicalUrl ? `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />` : ''}
    <meta property="og:image" content="${escapeAttr(resolvedOgImage)}" />

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeAttr(metaTitle)}" />
    <meta name="twitter:description" content="${escapeAttr(metaDescription)}" />
    <meta name="twitter:image" content="${escapeAttr(resolvedOgImage)}" />

    <!-- CSS crítico inline para renderização imediata acima da dobra -->
    <style>${assets.criticalCss}</style>
    <link rel="stylesheet" href="${escapeAttr(assets.cssPublicPath)}" />
    ${schemaHtml}
  </head>
  <body>
    <a class="skip-link" href="#contenido-principal">Saltar al contenido principal</a>

    ${renderHeader({ site, navigation, currentPath })}

    <main id="contenido-principal" class="site-main" tabindex="-1">
      ${content}
    </main>

    ${renderFooter({ site, navigation, pages })}
    ${renderNoticeBanner(site)}
    ${showStickyCta ? renderStickyMobileCta(topBrand) : ''}

    <script type="module" src="${escapeAttr(assets.jsPublicPath)}"></script>
    ${renderCloudflareAnalytics(site.cloudflare_analytics_token)}
  </body>
</html>
`;
}