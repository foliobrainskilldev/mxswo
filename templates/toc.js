/**
 * Sumário automático (Table of Contents) gerado a partir dos H2 e H3 do Markdown.
 * Preparado com atributos `data-toc` e `data-toc-link` para scroll-spy via IntersectionObserver.
 */

import { escapeHtml, escapeAttr } from './escape.js';

/**
 * Renderiza o sumário automático.
 * @param {Array<{ level: number, id: string, text: string }>} toc
 * @returns {string}
 */
export function renderToc(toc) {
  if (!Array.isArray(toc) || toc.length < 2) return '';

  const itemsHtml = toc
    .map(
      (item) => `
      <li class="toc__item toc__item--h${Number(item.level)}">
        <a class="toc__link" href="#${escapeAttr(item.id)}" data-toc-link="${escapeAttr(item.id)}">
          ${escapeHtml(item.text)}
        </a>
      </li>`
    )
    .join('');

  return `
<nav class="toc" aria-label="Tabla de contenido" data-toc>
  <details class="toc__details" open>
    <summary class="toc__title">En esta guía</summary>
    <ol class="toc__list">
      ${itemsHtml}
    </ol>
  </details>
</nav>`;
}