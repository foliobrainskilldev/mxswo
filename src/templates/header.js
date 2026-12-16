/**
 * Cabeçalho Mocaplay - Estilo Portal de Notícias Esportivas.
 * Inclui Topbar dark e Navbar limpa.
 */

import { escapeHtml, escapeAttr } from './escape.js';

/**
 * Renderiza o cabeçalho do site.
 * @param {{ site: object, navigation: object, currentPath: string }} params
 * @returns {string}
 */
export function renderHeader({ site, navigation, currentPath }) {
  const links = Array.isArray(navigation?.header_links) ? navigation.header_links : [];
  
  // Utiliza o logo configurado no painel ou um padrão fallback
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
  <!-- Topbar estilo portal (Visível no desktop) -->
  <div class="site-header__topbar">
    <div class="container" style="display: flex; justify-content: space-between;">
      <span>Tendencia: Las mejores cuotas en México</span>
      <span>${escapeHtml(site.site_name)} Oficial</span>
    </div>
  </div>

  <div class="container site-header__inner">
    <!-- Logotipo Mocaplay (com espaço para a imagem oficial) -->
    <a class="site-brand" href="/" aria-label="${escapeAttr(site.site_name)} — Inicio">
      <img
        class="site-brand__logo"
        src="${escapeAttr(logoSrc)}"
        alt="${escapeAttr(site.site_name)}"
        width="180"
        height="40"
        decoding="async"
      />
    </a>

    <!-- Botão Mobile -->
    <button
      type="button"
      class="nav-toggle"
      data-nav-toggle
      aria-expanded="false"
      aria-controls="nav-principal"
      aria-label="Abrir menú"
    >
      <span class="nav-toggle__bar" aria-hidden="true"></span>
      <span class="nav-toggle__bar" aria-hidden="true"></span>
      <span class="nav-toggle__bar" aria-hidden="true"></span>
    </button>

    <!-- Menu Principal -->
    <nav id="nav-principal" class="site-nav" data-nav-menu aria-label="Navegación principal">
      <ul class="site-nav__list">
        ${navItemsHtml}
      </ul>
    </nav>
  </div>
</header>`;
}