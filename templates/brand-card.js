/**
 * Card detalhado de marca em destaque (usado em páginas com `featured_brand`).
 * Exibe bônus, métodos de pagamento, licença, prós/contras, data de verificação e CTA seguro.
 */

import { escapeHtml, escapeAttr, formatDateEsMx } from './escape.js';

/**
 * Renderiza o card detalhado de uma marca.
 * @param {{ brand: object, site: object }} params
 * @returns {string}
 */
export function renderBrandCard({ brand, site }) {
  if (!brand) return '';

  const isTop = Number(brand.rank) === 1;
  const href = brand.is_affiliate ? `/go/${encodeURIComponent(brand.slug)}` : brand.direct_url;
  const rel = brand.is_affiliate ? 'sponsored nofollow noopener' : 'noopener noreferrer';
  const trackEvent = brand.is_affiliate ? 'cta_brand_card_affiliate' : 'cta_brand_card_direct';

  const ratingFormatted = typeof brand.rating === 'number' ? brand.rating.toFixed(1) : escapeHtml(brand.rating);

  const paymentsHtml = (brand.payment_methods || [])
    .map((m) => `<span class="payment-chip">${escapeHtml(m)}</span>`)
    .join('');

  const prosHtml = (brand.pros || [])
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  const consHtml = (brand.cons || [])
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  const appText =
    brand.app_android && brand.app_ios
      ? 'Android (APK) e iOS'
      : brand.app_android
        ? 'Android'
        : brand.app_ios
          ? 'iOS'
          : 'Solo versión web móvil';

  return `
<section class="brand-card${isTop ? ' brand-card--featured' : ''}" aria-label="Ficha técnica de ${escapeAttr(brand.name)}">
  <div class="brand-card__header">
    <div class="brand-card__identity">
      <div class="brand-card__badges">
        <span class="rank-pill${isTop ? ' rank-pill--top' : ''}">#${Number(brand.rank)} en nuestro Top 5</span>
        ${isTop ? '<span class="choice-badge">Nuestra elección</span>' : ''}
      </div>
      <div class="brand-card__title-row">
        <img
          class="brand-card__logo"
          src="${escapeAttr(brand.logo)}"
          alt="Logo de ${escapeAttr(brand.name)}"
          width="136"
          height="44"
          loading="lazy"
          decoding="async"
        />
        <div>
          <h2 class="brand-card__name">${escapeHtml(brand.name)}</h2>
          ${brand.badge ? `<p class="brand-card__subtitle">${escapeHtml(brand.badge)}</p>` : ''}
        </div>
      </div>
    </div>

    <div class="brand-card__score">
      <div class="rating-pill rating-pill--lg">
        <span class="rating-pill__star" aria-hidden="true">&#9733;</span>
        <strong>${escapeHtml(ratingFormatted)}</strong><span class="rating-pill__max">/5</span>
      </div>
      ${
        brand.last_verified
          ? `<span class="brand-card__verified">Verificado: <time datetime="${escapeAttr(brand.last_verified)}">${escapeHtml(formatDateEsMx(brand.last_verified))}</time></span>`
          : ''
      }
    </div>
  </div>

  <div class="brand-card__bonus">
    <span class="brand-card__bonus-label">Oferta de bienvenida</span>
    <p class="brand-card__bonus-headline">${escapeHtml(brand.bonus_headline)}</p>
    <p class="brand-card__bonus-details">${escapeHtml(brand.bonus_details)}</p>
  </div>

  <dl class="brand-card__specs">
    <div class="brand-card__spec">
      <dt>Depósito mínimo</dt>
      <dd>${escapeHtml(brand.min_deposit)}</dd>
    </div>
    <div class="brand-card__spec">
      <dt>Tiempo de retiro</dt>
      <dd>${escapeHtml(brand.withdrawal_time)}</dd>
    </div>
    <div class="brand-card__spec">
      <dt>Aplicación móvil</dt>
      <dd>${escapeHtml(appText)}</dd>
    </div>
    <div class="brand-card__spec">
      <dt>Licencia / Permiso</dt>
      <dd>${escapeHtml(brand.license_info)}</dd>
    </div>
  </dl>

  <div class="brand-card__payments">
    <span class="brand-card__section-label">Métodos de pago en México:</span>
    <div class="payment-chips">${paymentsHtml}</div>
  </div>

  ${brand.short_review ? `<p class="brand-card__summary">${escapeHtml(brand.short_review)}</p>` : ''}

  <div class="brand-card__pros-cons">
    <div class="pros-box">
      <h3>Ventajas</h3>
      <ul>${prosHtml}</ul>
    </div>
    <div class="cons-box">
      <h3>Aspectos a considerar</h3>
      <ul>${consHtml}</ul>
    </div>
  </div>

  <div class="brand-card__actions">
    <a
      class="btn btn--primary btn--lg"
      href="${escapeAttr(href)}"
      target="_blank"
      rel="${escapeAttr(rel)}"
      data-track="${escapeAttr(trackEvent)}"
      data-brand="${escapeAttr(brand.slug)}"
    >
      Visitar ${escapeHtml(brand.name)} ahora
    </a>
    <p class="brand-card__disclaimer">
      +18 · Aplican términos y condiciones. ${
        brand.is_affiliate
          ? `${escapeHtml(site.affiliate_disclosure_short)} <a href="/aviso-de-afiliados/">Más información</a>.`
          : 'Enlace directo sin relación de afiliación.'
      }
    </p>
  </div>
</section>`;
}