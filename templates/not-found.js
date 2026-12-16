/**
 * Página 404 estática (dist/404.html) com links úteis para recuperar a navegação.
 */

import { renderLayout } from './layout.js';

/**
 * Renderiza a página 404 em espanhol mexicano.
 * @param {{ site: object, navigation: object, brands: object[], pages: object[], assets: object }} context
 * @returns {string}
 */
export function renderNotFoundPage({ site, navigation, brands, pages, assets }) {
  const content = `
<section class="not-found">
  <div class="container not-found__inner">
    <span class="pill-tag">Error 404</span>
    <h1 class="not-found__title">No encontramos la página que buscas</h1>
    <p class="not-found__text">
      Es posible que el enlace haya cambiado o que la dirección tenga un error de escritura.
      Puedes volver a la comparativa principal o visitar nuestras guías más consultadas para México.
    </p>
    <div class="not-found__actions">
      <a class="btn btn--primary btn--lg" href="/">Ir a la comparativa Top 5</a>
      <a class="btn btn--outline btn--lg" href="/1win-mexico-opiniones/">Reseña de 1win México</a>
    </div>
    <ul class="not-found__links">
      <li><a href="/casas-de-apuestas-oxxo-mexico/">Casas de apuestas con OXXO</a></li>
      <li><a href="/casinos-online-spei-retiro-rapido/">Casinos con depósito y retiro por SPEI</a></li>
      <li><a href="/codigo-promocional-1win-mexico/">Código promocional 1win México</a></li>
      <li><a href="/descargar-1win-apk-android-mexico/">Descargar app 1win Android / iOS</a></li>
    </ul>
  </div>
</section>`;

  return renderLayout({
    site,
    navigation,
    brands,
    pages,
    assets,
    metaTitle: `Página no encontrada (404) | ${site.site_name}`,
    metaDescription: 'La página solicitada no existe. Explora nuestra comparativa de casas de apuestas y guías para México.',
    noindex: true,
    isNotFound: true,
    currentPath: '/404.html',
    showStickyCta: false,
    content,
  });
}