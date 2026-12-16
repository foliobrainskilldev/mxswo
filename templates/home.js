/**
 * Template da Página Inicial (/).
 * Exibe Hero, Tabela Comparativa Top 5 (1win em destaque), Cards dos 4 pilares,
 * Pontos de confiança (EEAT) e FAQ.
 */

import { escapeHtml, escapeAttr, formatDateEsMx } from './escape.js';
import { renderLayout } from './layout.js';
import { renderComparisonTable } from './comparison-table.js';
import { renderFaq } from './faq.js';
import { renderHomeSchema } from './schema.js';

/**
 * Retorna um ícone SVG inline leve para cada pilar (sem fontes externas).
 * @param {string} name
 * @returns {string}
 */
function renderPillarIcon(name) {
  switch (name) {
    case 'payments':
      return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`;
    case 'review':
      return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
    case 'app':
      return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>`;
    case 'trust':
    default:
      return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>`;
  }
}

/**
 * Renderiza a Home completa em HTML estático.
 * @param {{ site: object, navigation: object, home: object, brands: object[], pages: object[], assets: object, buildDate: string }} context
 * @returns {string}
 */
export function renderHomePage({ site, navigation, home, brands, pages, assets, buildDate }) {
  const updatedDate = home.updated_at || buildDate;
  const pillarCards = Array.isArray(home.pillar_cards) ? home.pillar_cards : [];
  const trustPoints = Array.isArray(home.trust_points) ? home.trust_points : [];

  const pillarsHtml = pillarCards
    .map(
      (card) => `
      <article class="pillar-card">
        <div class="pillar-card__icon">${renderPillarIcon(card.icon)}</div>
        <h3 class="pillar-card__title">
          <a href="${escapeAttr(card.url)}">${escapeHtml(card.title)}</a>
        </h3>
        <p class="pillar-card__desc">${escapeHtml(card.description)}</p>
        <a class="pillar-card__link" href="${escapeAttr(card.url)}">Explorar guía &rarr;</a>
      </article>`
    )
    .join('');

  const trustHtml = trustPoints
    .map(
      (point) => `
      <li class="trust-card">
        <span class="trust-card__check" aria-hidden="true">&#10003;</span>
        <div>
          <h3 class="trust-card__title">${escapeHtml(point.title)}</h3>
          <p class="trust-card__desc">${escapeHtml(point.description)}</p>
        </div>
      </li>`
    )
    .join('');

  const content = `
<section class="hero">
  <div class="container hero__inner">
    <div class="hero__meta">
      <span class="pill-tag">Guía México · es-MX</span>
      <span class="hero__updated">Actualizado: <time datetime="${escapeAttr(updatedDate)}">${escapeHtml(formatDateEsMx(updatedDate))}</time></span>
    </div>
    <h1 class="hero__title">${escapeHtml(home.hero_title)}</h1>
    <p class="hero__subtitle">${escapeHtml(home.hero_subtitle)}</p>
    <div class="hero__actions">
      <a class="btn btn--primary btn--lg" href="#titulo-tabla-comparativa">Ver Top 5 Casas en México</a>
      <a class="btn btn--ghost btn--lg" href="/1win-mexico-opiniones/">Leer análisis de 1win México</a>
    </div>
  </div>
</section>

<div class="container page-stack">
  ${renderComparisonTable({
    brands,
    site,
    title: home.table_title,
    intro: home.table_intro,
  })}

  <section class="pillars-section" aria-labelledby="titulo-pilares">
    <div class="section-header">
      <h2 id="titulo-pilares">Guías esenciales para apostar desde México</h2>
      <p class="section-intro">
        Consulta nuestros análisis prácticos sobre depósitos en efectivo, transferencias bancarias, bonos de bienvenida y aplicaciones móviles.
      </p>
    </div>
    <div class="pillars-grid">
      ${pillarsHtml}
    </div>
  </section>

  <section class="trust-section" aria-labelledby="titulo-confianza">
    <div class="section-header">
      <h2 id="titulo-confianza">Cómo evaluamos cada operador (transparencia y criterio editorial)</h2>
      <p class="section-intro">
        Nuestro compromiso es ofrecer información clara, verificable y orientada al usuario mexicano, separando siempre el análisis editorial de los enlaces comerciales.
      </p>
    </div>
    <ul class="trust-grid">
      ${trustHtml}
    </ul>
    <div class="trust-section__links">
      <a class="btn btn--outline" href="/sobre-nosotros/">Conoce nuestra metodología</a>
      <a class="btn btn--outline" href="/juego-responsable/">Guía de Juego Responsable (+18)</a>
    </div>
  </section>

  ${renderFaq(home.faq, 'Preguntas frecuentes sobre casas de apuestas en México')}
</div>`;

  const schemaHtml = renderHomeSchema({ site, home });

  return renderLayout({
    site,
    navigation,
    brands,
    pages,
    assets,
    metaTitle: home.meta_title || site.site_name,
    metaDescription: home.meta_description || home.hero_subtitle,
    canonicalPath: '/',
    ogType: 'website',
    currentPath: '/',
    schemaHtml,
    showStickyCta: true,
    content,
  });
}