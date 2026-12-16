/**
 * Breadcrumbs visuais sincronizados com o Schema BreadcrumbList JSON-LD.
 */

import { escapeHtml, escapeAttr } from './escape.js';

/**
 * Constrói a lista padrão de breadcrumbs de uma página interna.
 * @param {object} page
 * @returns {Array<{ label: string, url: string }>}
 */
export function buildPageBreadcrumbs(page) {
  return [
    { label: 'Inicio', url: '/' },
    { label: page.title || page.h1, url: `/${page.slug}/` },
  ];
}

/**
 * Renderiza a trilha de navegação HTML acessível.
 * @param {Array<{ label: string, url: string }>} items
 * @returns {string}
 */
export function renderBreadcrumbs(items) {
  if (!Array.isArray(items) || items.length === 0) return '';

  const listItems = items
    .map((item, idx) => {
      const isLast = idx === items.length - 1;
      if (isLast) {
        return `<li class="breadcrumbs__item" aria-current="page"><span>${escapeHtml(item.label)}</span></li>`;
      }
      return `<li class="breadcrumbs__item"><a href="${escapeAttr(item.url)}">${escapeHtml(item.label)}</a></li>`;
    })
    .join('');

  return `
<nav class="breadcrumbs" aria-label="Ruta de navegación">
  <ol class="breadcrumbs__list">
    ${listItems}
  </ol>
</nav>`;
}