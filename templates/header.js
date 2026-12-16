/**
 * Cabeçalho principal com navegação responsiva acessível (sem dependências).
 */

import { escapeHtml, escapeAttr } from './escape.js';

/**
 * Renderiza o cabeçalho do site.
 * @param {{ site: object, navigation: object, currentPath: string }} params
 * @returns {string}
 */
export function renderHeader({ site, navigation, currentPath }) {
  const links = Array.isArray(navigation?.header_links) ? navigation.header_links : [];
  const logoSrc = site.logo || '/images/logo.svg';

  const navItemsHtml = links
    .map((link) => {
      const isActive = currentPath === link.url;
      return `
        <li class="site-nav__item">
          <a
            class="site-nav__link${isActive ? ' is-active' : ''}"
            href="${escapeAttr(link.url)}"
            ${isActive ? 'aria-current="page"' : ''}
          >${escapeHtml(link.label)}</a>
        </li>`;
    })
    .join('');

  return `
<header class="site-header">
  <div class="container site-header__inner">
    <a class="site-brand" href="/" aria-label="${escapeAttr(site.site_name)} — Inicio">
      <img
        class="site-brand__logo"
        src="${escapeAttr(logoSrc)}"
        alt="${escapeAttr(site.site_name)}"
        width="160"
        height="36"
        decoding="async"
      />
    </a>

    <button
      type="button"
      class="nav-toggle"
      data-nav-toggle
      aria-expanded="false"
      aria-controls="nav-principal"
      aria-label="Abrir menú de navegación"
    >
      <span class="nav-toggle__bar" aria-hidden="true"></span>
      <span class="nav-toggle__bar" aria-hidden="true"></span>
      <span class="nav-toggle__bar" aria-hidden="true"></span>
    </button>

    <nav id="nav-principal" class="site-nav" data-nav-menu aria-label="Navegación principal">
      <ul class="site-nav__list">
        ${navItemsHtml}
      </ul>
    </nav>
  </div>
</header>`;
}