/**
 * Template da Página Inicial (Mocaplay).
 * Estrutura visual de portal de notícias esportivas.
 */

import { escapeHtml, escapeAttr, formatDateEsMx } from './escape.js';
import { renderLayout } from './layout.js';
import { renderComparisonTable } from './comparison-table.js';
import { renderFaq } from './faq.js';
import { renderHomeSchema } from './schema.js';

export function renderHomePage({ site, navigation, home, brands, pages, assets, buildDate }) {
  const updatedDate = home.updated_at || buildDate;
  const pillarCards = Array.isArray(home.pillar_cards) ? home.pillar_cards : [];
  const trustPoints = Array.isArray(home.trust_points) ? home.trust_points : [];

  const pillarsHtml = pillarCards.map((card) => `
    <article class="pillar-card">
      <span class="pill-tag" style="position: absolute; top: 1rem; right: 1rem;">NUEVO</span>
      <h3 class="pillar-card__title">
        <a href="${escapeAttr(card.url)}">${escapeHtml(card.title)}</a>
      </h3>
      <p class="pillar-card__desc">${escapeHtml(card.description)}</p>
      <a class="pillar-card__link" href="${escapeAttr(card.url)}">Leer Artículo Completo &rarr;</a>
    </article>
  `).join('');

  const trustHtml = trustPoints.map((point) => `
    <li class="trust-card">
      <span class="trust-card__check" aria-hidden="true">&#10003;</span>
      <div>
        <h3 class="trust-card__title">${escapeHtml(point.title)}</h3>
        <p class="trust-card__desc">${escapeHtml(point.description)}</p>
      </div>
    </li>
  `).join('');

  const content = `
<!-- Manchete Principal (Hero) -->
<section class="hero">
  <div class="container hero__inner">
    <div class="hero__meta">
      <span class="pill-tag" style="background: #fff; color: var(--color-primary);">ÚLTIMA HORA</span>
      <span class="hero__updated">Actualizado: <time datetime="${escapeAttr(updatedDate)}">${escapeHtml(formatDateEsMx(updatedDate))}</time></span>
    </div>
    <h1 class="hero__title">${escapeHtml(home.hero_title)}</h1>
    <p class="hero__subtitle">${escapeHtml(home.hero_subtitle)}</p>
    <div class="hero__actions">
      <a class="btn btn--primary btn--lg" href="#ranking-casas">Ver Ranking Oficial</a>
    </div>
  </div>
</section>

<div class="container page-stack">
  
  <!-- Tabela com visual de "Placar / Ranking" -->
  <div id="ranking-casas" style="scroll-margin-top: 100px;">
    ${renderComparisonTable({ brands, site, title: home.table_title, intro: home.table_intro })}
  </div>

  <!-- Últimas Notícias / Guias -->
  <section class="pillars-section" aria-labelledby="titulo-noticias">
    <div class="section-header" style="display: flex; justify-content: space-between; align-items: flex-end;">
      <div>
        <h2 id="titulo-noticias">Titulares y Guías</h2>
        <p class="section-intro">Análisis profundo sobre métodos de pago y bonos en México.</p>
      </div>
    </div>
    <div class="pillars-grid">
      ${pillarsHtml}
    </div>
  </section>

  <!-- EEAT - Caixa Escura Estilo Footer de Portal -->
  <section class="trust-section" aria-labelledby="titulo-confianza">
    <div class="section-header">
      <h2 id="titulo-confianza">Estándar Editorial Mocaplay</h2>
      <p class="section-intro">Nuestra metodología para evaluar plataformas en México.</p>
    </div>
    <ul class="trust-grid">
      ${trustHtml}
    </ul>
    <div class="trust-section__links">
      <a class="btn btn--outline" href="/sobre-nosotros/">Conoce al equipo</a>
      <a class="btn btn--outline" href="/juego-responsable/">Juego Responsable (+18)</a>
    </div>
  </section>

  ${renderFaq(home.faq, 'Preguntas Frecuentes')}
</div>`;

  const schemaHtml = renderHomeSchema({ site, home });

  return renderLayout({
    site, navigation, brands, pages, assets,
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