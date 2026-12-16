/**
 * Template das páginas internas (Estilo Notícia / Reportagem).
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
  pagos: 'Finanzas & Pagos',
  'resena-bonos': 'Análisis de Operador',
  app: 'Tecnología Móvil',
  institucional: 'Corporativo',
};

function pickRelatedPages(currentPage, allPages) {
  const candidates = (allPages || []).filter(p => p.slug !== currentPage.slug && !p.noindex && p.pillar !== 'institucional');
  const samePillar = candidates.filter(p => p.pillar === currentPage.pillar);
  const otherPillars = candidates.filter(p => p.pillar !== currentPage.pillar);
  return [...samePillar, ...otherPillars].slice(0, 3);
}

export function renderContentPage({ site, navigation, brands, pages, page, assets, buildDate }) {
  const canonicalPath = `/${page.slug}/`;
  const breadcrumbs = buildPageBreadcrumbs(page);
  const featuredBrand = page.featured_brand ? brands.find(b => b.slug === page.featured_brand) || null : null;

  const pillarLabel = PILLAR_LABELS[page.pillar] || 'Noticia';
  const updatedDate = page.updated_at || page.published_at || buildDate;
  const tocHtml = renderToc(page.toc);
  const hasToc = Boolean(tocHtml);
  const relatedPages = pickRelatedPages(page, pages);

  const relatedHtml = relatedPages.length > 0 ? `
<section class="related-section" aria-labelledby="titulo-relacionadas" style="margin-top: 3rem; border-top: 4px solid var(--color-primary); padding-top: 2rem;">
  <h2 id="titulo-relacionadas" style="margin-bottom: 1.5rem;">Historias Relacionadas</h2>
  <div class="related-grid">
    ${relatedPages.map(relPage => `
      <article class="related-card">
        <span class="pill-tag" style="margin-bottom: 0.5rem;">${escapeHtml(PILLAR_LABELS[relPage.pillar] || 'Guía')}</span>
        <h3 class="related-card__title">
          <a href="/${escapeAttr(relPage.slug)}/">${escapeHtml(relPage.title || relPage.h1)}</a>
        </h3>
      </article>`).join('')}
  </div>
</section>` : '';

  const heroImageHtml = page.hero_image ? `
  <figure class="article-hero-media" style="margin-bottom: 2rem; border-radius: 4px; overflow: hidden; border: 1px solid var(--color-border);">
    <img src="${escapeAttr(page.hero_image)}" alt="${escapeAttr(page.h1)}" width="960" height="540" decoding="async" />
  </figure>` : '';

  const content = `
<article class="page-article">
  <!-- Cabeçalho da Notícia -->
  <header class="page-header">
    <div class="container">
      ${renderBreadcrumbs(breadcrumbs)}
      <span class="pill-tag" style="background: var(--color-white); color: var(--color-primary); margin-bottom: 1rem;">${escapeHtml(pillarLabel)}</span>
      <h1 class="page-header__title" style="font-size: var(--text-3xl);">${escapeHtml(page.h1)}</h1>
      ${page.intro ? `<p class="page-header__intro">${escapeHtml(page.intro)}</p>` : ''}
      
      <div class="article-meta" style="margin-top: 2rem; padding-top: 1rem; border-top: 1px solid rgba(255,255,255,0.2);">
        <span>Por <strong>Redacción Mocaplay</strong></span>
        <span class="article-meta__sep" aria-hidden="true">|</span>
        <span><time datetime="${escapeAttr(updatedDate)}">${escapeHtml(formatDateEsMx(updatedDate))}</time></span>
      </div>
    </div>
  </header>

  <div class="container page-stack">
    ${heroImageHtml}
    ${featuredBrand ? renderBrandCard({ brand: featuredBrand, site }) : ''}
    ${page.show_comparison_table ? renderComparisonTable({ brands, site, title: 'Ranking Actualizado', intro: 'Los mejores operadores evaluados por nuestro equipo.' }) : ''}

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

  const schemaHtml = renderPageSchema({ site, page, breadcrumbs, featuredBrand, buildDate });
  const ogType = page.schema_type === 'WebPage' ? 'website' : 'article';

  return renderLayout({
    site, navigation, brands, pages, assets,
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