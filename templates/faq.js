/**
 * Componente de Perguntas Frequentes (FAQ) 100% nativo em HTML (<details>/<summary>),
 * sem necessidade de JavaScript no navegador.
 */

import { escapeHtml } from './escape.js';

/**
 * Renderiza a seção de FAQ.
 * @param {Array<{ question: string, answer: string }>} items
 * @param {string} [heading='Preguntas frecuentes']
 * @returns {string}
 */
export function renderFaq(items, heading = 'Preguntas frecuentes') {
  if (!Array.isArray(items) || items.length === 0) return '';

  const validItems = items.filter((item) => item && item.question && item.answer);
  if (validItems.length === 0) return '';

  const itemsHtml = validItems
    .map(
      (item, index) => `
      <details class="faq-item"${index === 0 ? ' open' : ''}>
        <summary class="faq-item__question">
          <span>${escapeHtml(item.question)}</span>
          <span class="faq-item__icon" aria-hidden="true"></span>
        </summary>
        <div class="faq-item__answer">
          <p>${escapeHtml(item.answer)}</p>
        </div>
      </details>`
    )
    .join('');

  return `
<section class="faq-section" id="preguntas-frecuentes" aria-labelledby="titulo-faq">
  <h2 id="titulo-faq" class="faq-section__title">${escapeHtml(heading)}</h2>
  <div class="faq-list">
    ${itemsHtml}
  </div>
</section>`;
}