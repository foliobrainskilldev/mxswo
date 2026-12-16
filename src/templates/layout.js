/**
 * Layout HTML5 base para Mocaplay.
 */

import { escapeHtml, escapeAttr, toAbsoluteUrl } from './escape.js';
import { renderHeader } from './header.js';
import { renderFooter } from './footer.js';

function renderNoticeBanner(site) {
  return `
<aside class="notice-banner" data-notice-banner role="region" aria-label="Aviso de mayoría de edad" hidden style="border-top: 3px solid var(--color-accent);">
  <div class="container notice-banner__inner">
    <p class="notice-banner__text">
      <strong class="pill-tag">+18</strong>
      ${escapeHtml(site.age_notice_text)}
      Consulta nuestra <a href="/politica-de-privacidad/">Política de Privacidad</a> y <a href="/juego-responsable/">Juego Responsable</a>.
    </p>
    <button type="button" class="btn btn--secondary btn--sm" data-notice-dismiss>Entendido</button>
  </div>
</aside>`;
}

function renderStickyMobileCta(topBrand) {
  if (!topBrand) return '';
  const href = topBrand.is_affiliate ? `/go/${encodeURIComponent(topBrand.slug)}` : topBrand.direct_url;
  const rel = topBrand.is_affiliate ? 'sponsored nofollow noopener' : 'noopener noreferrer';

  return `
<div class="sticky-cta" data-sticky-cta aria-hidden="true" style="background: var(--color-primary); border-top: 3px solid var(--color-accent);">
  <div class="sticky-cta__inner">
    <div class="sticky-cta__info">
      <span class="sticky-cta__badge" style="color: var(--color-accent);">#1 · RECOMENDADO</span>
      <strong class="sticky-cta__name" style="text-transform: uppercase;">${escapeHtml(topBrand.name)}</strong>
    </div>
    <a class="btn btn--primary btn--sm sticky-cta__btn" href="${escapeAttr(href)}" target="_blank" rel="${escapeAttr(rel)}" data-track="cta_sticky_mobile" data-brand="${escapeAttr(topBrand.slug)}">
      Visitar sitio
    </a>
  </div>
</div>`;
}

function renderCloudflareAnalytics(token) {
  if (!token || !String(token).trim()) return '';
  const beaconJson = JSON.stringify({ token: String(token).trim() });
  return `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon="${escapeAttr(beaconJson)}"></script>`;
}

export function renderLayout({
  site, navigation, brands, pages, assets, metaTitle, metaDescription, canonicalPath, ogType = 'website', ogImage, noindex = false, isNotFound = false, currentPath, schemaHtml = '', showStickyCta = true, content,
}) {
  const locale = site.locale || 'es-MX';
  const baseUrl = site.site_url.replace(/\/+$/, '');
  const canonicalUrl = canonicalPath ? `${baseUrl}${canonicalPath}` : '';
  const resolvedOgImage = toAbsoluteUrl(ogImage || site.og_default_image || '/images/og-default.svg', baseUrl);
  const faviconHref = site.favicon || '/images/favicon.svg';
  const topBrand = Array.isArray(brands) ? brands.find((b) => Number(b.rank) === 1) : null;

  const robotsMeta = noindex ? '<meta name="robots" content="noindex, follow" />' : '<meta name="robots" content="index, follow, max-image-preview:large" />';
  const canonicalTags = !isNotFound && canonicalUrl ? `
    <link rel="canonical" href="${escapeAttr(canonicalUrl)}" />
    <link rel="alternate" hreflang="${escapeAttr(locale)}" href="${escapeAttr(canonicalUrl)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeAttr(canonicalUrl)}" />` : '';

  return `<!doctype html>
<html lang="${escapeAttr(locale)}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(metaTitle)}</title>
    <meta name="description" content="${escapeAttr(metaDescription)}" />
    ${robotsMeta}${canonicalTags}
    <link rel="icon" href="${escapeAttr(faviconHref)}" type="image/svg+xml" />
    <meta name="theme-color" content="#000000" />
    <meta property="og:type" content="${escapeAttr(ogType)}" />
    <meta property="og:locale" content="${escapeAttr(locale.replace('-', '_'))}" />
    <meta property="og:site_name" content="${escapeAttr(site.site_name)}" />
    <meta property="og:title" content="${escapeAttr(metaTitle)}" />
    <meta property="og:description" content="${escapeAttr(metaDescription)}" />
    ${canonicalUrl ? `<meta property="og:url" content="${escapeAttr(canonicalUrl)}" />` : ''}
    <meta property="og:image" content="${escapeAttr(resolvedOgImage)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeAttr(metaTitle)}" />
    <meta name="twitter:description" content="${escapeAttr(metaDescription)}" />
    <meta name="twitter:image" content="${escapeAttr(resolvedOgImage)}" />
    <style>${assets.criticalCss}</style>
    <link rel="stylesheet" href="${escapeAttr(assets.cssPublicPath)}" />
    ${schemaHtml}
  </head>
  <body>
    <a class="skip-link" href="#contenido-principal">Saltar al contenido</a>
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
</html>`;
}