/**
 * Template das páginas internas de conteúdo (os 4 pilares).
 * Inclui Breadcrumbs, datas de atualização/verificação, Card de marca em destaque,
 * Tabela comparativa opcional, TOC com scroll-spy, conteúdo Markdown, links internos e FAQ.
 */

import { escapeHtml, escapeAttr, formatDateEsMx } from './escape.js';
import { renderLayout } from './layout.js';
import { buildPageBreadcrumbs, renderBreadcrumbs } from './breadcrumbs.js';
import { renderToc } from './toc.js';
import { renderComparisonTable } from './comparison-table.js';
import { renderBrandCard } from './brand-card.js';
import { renderFaq } from './faq.js';
import { renderPageSchema } from './schema.js';

const PILLAR_LABELS = {
  pagos: 'Pagos locales en México',
  'resena-bonos': 'Reseña y Bonos',
  app: 'App Móvil (Android / iOS)',
  institucional: 'Confianza y Legal',
};

/**
 * Seleciona até 3 páginas relacionadas priorizando outros pilares úteis para interlinking interno.
 * @param {object} currentPage
 * @param {object[]} allPages
 * @returns {object[]}
 */
function pickRelatedPages(currentPage, allPages) {
  const candidates = (allPages || []).filter(
    (p) => p.slug !== currentPage.slug && !p.noindex && p.pillar !== 'institucional'
  );

  const samePillar = candidates.filter((p) => p.pillar === currentPage.pillar);
  const otherPillars = candidates.filter((p) => p.pillar !== currentPage.pillar);

  return [...samePillar, ...otherPillars].slice(0, 3);
}

/**
 * Renderiza uma página interna completa em HTML estático.
 * @param {{ site: object, navigation: object, brands: object[], pages: object[], page: object, assets: object, buildDate: string }} context
 * @returns {string}
 */
export function renderContentPage({ site, navigation, brands, pages, page, assets, buildDate }) {
  const canonicalPath = `/${page.slug}/`;
  const breadcrumbs = buildPageBreadcrumbs(page);
  const featuredBrand = page.featured_brand
    ? brands.find((b) => b.slug === page.featured_brand) || null
    : null;

  const pillarLabel = PILLAR_LABELS[page.pillar] || 'Guía México';
  const publishedDate = page.published_at || buildDate;
  const updatedDate = page.updated_at || publishedDate;
  const tocHtml = renderToc(page.toc);
  const hasToc = Boolean(tocHtml);

  const relatedPages = pickRelatedPages(page, pages);
  const relatedHtml =
    relatedPages.length > 0
      ? `
<section class="related-section" aria-labelledby="titulo-relacionadas">
  <h2 id="titulo-relacionadas">Otras guías recomendadas para México</h2>
  <div class="related-grid">
    ${relatedPages
      .map(
        (relPage) => `
      <article class="related-card">
        <span class="related-card__pillar">${escapeHtml(PILLAR_LABELS[relPage.pillar] || 'Guía')}</span>
        <h3 class="related-card__title">
          <a href="/${escapeAttr(relPage.slug)}/">${escapeHtml(relPage.title || relPage.h1)}</a>
        </h3>
        <p class="related-card__intro">${escapeHtml(relPage.meta_description)}</p>
      </article>`
      )
      .join('')}
  </div>
</section>`
      : '';

  const heroImageHtml = page.hero_image
    ? `
  <figure class="article-hero-media">
    <img
      src="${escapeAttr(page.hero_image)}"
      alt="${escapeAttr(page.h1)}"
      width="960"
      height="540"
      decoding="async"
    />
  </figure>`
    : '';

  const content = `
<article class="page-article">
  <header class="page-header">
    <div class="container">
      ${renderBreadcrumbs(breadcrumbs)}
      <span class="pill-tag">${escapeHtml(pillarLabel)}</span>
      <h1 class="page-header__title">${escapeHtml(page.h1)}</h1>
      ${page.intro ? `<p class="page-header__intro">${escapeHtml(page.intro)}</p>` : ''}

      <div class="article-meta">
        <span>Actualizado el <time datetime="${escapeAttr(updatedDate)}">${escapeHtml(formatDateEsMx(updatedDate))}</time></span>
        ${
          featuredBrand?.last_verified
            ? `<span class="article-meta__sep" aria-hidden="true">·</span>
               <span>Última verificación de ${escapeHtml(featuredBrand.name)}: <time datetime="${escapeAttr(featuredBrand.last_verified)}">${escapeHtml(formatDateEsMx(featuredBrand.last_verified))}</time></span>`
            : ''
        }
        <span class="article-meta__sep" aria-hidden="true">·</span>
        <span>+18 · Juego Responsable</span>
      </div>
    </div>
  </header>

  <div class="container page-stack">
    ${heroImageHtml}

    ${featuredBrand ? renderBrandCard({ brand: featuredBrand, site }) : ''}

    ${
      page.show_comparison_table
        ? renderComparisonTable({
            brands,
            site,
            title: 'Comparativa Top 5 Casas de Apuestas en México',
            intro: 'Compara bonos, pagos locales (OXXO/SPEI), aplicaciones móviles y calificación editorial.',
          })
        : ''
    }

    <div class="content-layout${hasToc ? ' content-layout--with-toc' : ''}">
      ${hasToc ? `<aside class="content-sidebar">${tocHtml}</aside>` : ''}

      <div class="prose">
        ${page.contentHtml}
      </div>
    </div>

    ${renderFaq(page.faq)}

    ${relatedHtml}
  </div>
</article>`;

  const schemaHtml = renderPageSchema({
    site,
    page,
    breadcrumbs,
    featuredBrand,
    buildDate,
  });

  const ogType = page.schema_type === 'WebPage' ? 'website' : 'article';

  return renderLayout({
    site,
    navigation,
    brands,
    pages,
    assets,
    metaTitle: page.meta_title,
    metaDescription: page.meta_description,
    canonicalPath,
    ogType,
    ogImage: page.hero_image || site.og_default_image,
    noindex: Boolean(page.noindex),
    currentPath: canonicalPath,
    schemaHtml,
    showStickyCta: page.pillar !== 'institucional',
    content,
  });
}