/**
 * Tabela comparativa principal com EXATAMENTE 5 marcas.
 * - Acima da tabela: aviso curto de afiliação com link para /aviso-de-afiliados/
 * - Posição #1: destaque visual, selo "Nuestra elección" e link /go/<slug> com rel="sponsored nofollow noopener"
 * - Posições #2 a #5: link direto com rel="noopener noreferrer"
 * - Telas < 720px: transforma-se em cards responsivos via CSS usando atributos data-label
 */

import { escapeHtml, escapeAttr, formatDateEsMx } from './escape.js';

/**
 * Renderiza o resumo de disponibilidade de aplicativos Android/iOS.
 * @param {object} brand
 * @returns {string}
 */
function renderAppSupport(brand) {
  const platforms = [];
  if (brand.app_android) platforms.push('Android');
  if (brand.app_ios) platforms.push('iOS');
  if (platforms.length === 0) return '<span class="muted">Solo web móvil</span>';
  return `<span class="app-support">${escapeHtml(platforms.join(' / '))}</span>`;
}

/**
 * Renderiza uma linha da tabela comparativa.
 * @param {object} brand
 * @returns {string}
 */
function renderBrandRow(brand) {
  const rank = Number(brand.rank);
  const isTop = rank === 1;
  const href = brand.is_affiliate ? `/go/${encodeURIComponent(brand.slug)}` : brand.direct_url;
  const rel = brand.is_affiliate ? 'sponsored nofollow noopener' : 'noopener noreferrer';
  const trackEvent = brand.is_affiliate ? 'cta_table_affiliate' : 'cta_table_direct';
  const ctaText = brand.is_affiliate ? `Ir a ${brand.name}` : `Visitar sitio`;

  const paymentsHtml = (brand.payment_methods || [])
    .map((method) => `<span class="payment-chip">${escapeHtml(method)}</span>`)
    .join('');

  const ratingFormatted = typeof brand.rating === 'number' ? brand.rating.toFixed(1) : escapeHtml(brand.rating);

  return `
<tr class="cmp-row${isTop ? ' is-featured' : ''}">
  <td class="cmp-cell cmp-cell--rank" data-label="Posición">
    <span class="rank-pill${isTop ? ' rank-pill--top' : ''}" aria-label="Posición ${rank}">#${rank}</span>
  </td>

  <td class="cmp-cell cmp-cell--brand" data-label="Marca">
    <div class="brand-cell">
      ${isTop ? '<span class="choice-badge">Nuestra elección</span>' : ''}
      <div class="brand-cell__head">
        <img
          class="brand-cell__logo"
          src="${escapeAttr(brand.logo)}"
          alt="Logo de ${escapeAttr(brand.name)}"
          width="112"
          height="36"
          loading="lazy"
          decoding="async"
        />
        <strong class="brand-cell__name">${escapeHtml(brand.name)}</strong>
      </div>
      ${brand.badge ? `<span class="brand-cell__badge">${escapeHtml(brand.badge)}</span>` : ''}
    </div>
  </td>

  <td class="cmp-cell cmp-cell--bonus" data-label="Bono">
    <strong class="bonus-headline">${escapeHtml(brand.bonus_headline)}</strong>
    ${brand.min_deposit ? `<span class="bonus-meta">Dep. mín.: ${escapeHtml(brand.min_deposit)}</span>` : ''}
  </td>

  <td class="cmp-cell cmp-cell--payments" data-label="Métodos de pago">
    <div class="payment-chips">${paymentsHtml}</div>
  </td>

  <td class="cmp-cell cmp-cell--app" data-label="App">
    ${renderAppSupport(brand)}
  </td>

  <td class="cmp-cell cmp-cell--rating" data-label="Calificación">
    <div class="rating-pill" aria-label="Calificación ${escapeAttr(ratingFormatted)} de 5">
      <span class="rating-pill__star" aria-hidden="true">&#9733;</span>
      <strong>${escapeHtml(ratingFormatted)}</strong><span class="rating-pill__max">/5</span>
    </div>
  </td>

  <td class="cmp-cell cmp-cell--cta" data-label="Acceso">
    <a
      class="btn ${isTop ? 'btn--primary' : 'btn--outline'} cmp-cta"
      href="${escapeAttr(href)}"
      target="_blank"
      rel="${escapeAttr(rel)}"
      data-track="${escapeAttr(trackEvent)}"
      data-brand="${escapeAttr(brand.slug)}"
    >
      ${escapeHtml(ctaText)}
    </a>
    ${
      isTop
        ? '<a class="cmp-review-link" href="/1win-mexico-opiniones/">Leer reseña completa</a>'
        : '<span class="cmp-direct-note">Enlace directo oficial</span>'
    }
  </td>
</tr>`;
}

/**
 * Renderiza o bloco completo da tabela comparativa com aviso de afiliação acima.
 * @param {{ brands: object[], site: object, title?: string, intro?: string }} params
 * @returns {string}
 */
export function renderComparisonTable({ brands, site, title, intro }) {
  const sorted = [...(brands || [])].sort((a, b) => Number(a.rank) - Number(b.rank));
  const latestVerified = sorted
    .map((b) => b.last_verified)
    .filter(Boolean)
    .sort()
    .pop();

  const rowsHtml = sorted.map(renderBrandRow).join('');

  return `
<section class="comparison-section" data-comparison-table aria-labelledby="titulo-tabla-comparativa">
  ${
    title
      ? `<div class="section-header">
          <h2 id="titulo-tabla-comparativa">${escapeHtml(title)}</h2>
          ${intro ? `<p class="section-intro">${escapeHtml(intro)}</p>` : ''}
        </div>`
      : '<h2 id="titulo-tabla-comparativa" class="sr-only">Tabla comparativa de casas de apuestas en México</h2>'
  }

  <div class="affiliate-disclosure" role="note">
    <p>
      ${escapeHtml(site.affiliate_disclosure_short)}
      <a href="/aviso-de-afiliados/">Ver aviso de afiliados completo</a>.
    </p>
  </div>

  <div class="cmp-table-wrap">
    <table class="cmp-table">
      <thead>
        <tr>
          <th scope="col">Posición</th>
          <th scope="col">Marca</th>
          <th scope="col">Bono</th>
          <th scope="col">Métodos de pago</th>
          <th scope="col">App</th>
          <th scope="col">Calificación</th>
          <th scope="col">Enlace</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>
  </div>

  <p class="table-footnote">
    +18 · Solo mayores de edad en México · Aplican términos y condiciones de cada operador · Apostar implica riesgo.${
      latestVerified ? ` Última verificación de datos: <time datetime="${escapeAttr(latestVerified)}">${escapeHtml(formatDateEsMx(latestVerified))}</time>.` : ''
    }
  </p>
</section>`;
}