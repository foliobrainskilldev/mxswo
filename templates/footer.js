/**
 * Rodapé global com selo +18, texto de Juego Responsable, linha de ajuda configurável,
 * links institucionais (incluindo páginas com show_in_footer=true) e aviso legal.
 */

import { escapeHtml, escapeAttr } from './escape.js';

/**
 * Renderiza o rodapé presente em todas as páginas.
 * @param {{ site: object, navigation: object, pages: object[] }} params
 * @returns {string}
 */
export function renderFooter({ site, navigation, pages }) {
  const groups = Array.isArray(navigation?.footer_groups) ? navigation.footer_groups : [];

  // Coleta URLs já presentes nos grupos manuais do rodapé para evitar duplicidade
  const existingUrls = new Set();
  for (const group of groups) {
    for (const link of group.links || []) {
      existingUrls.add(link.url);
    }
  }

  // Inclui automaticamente páginas com show_in_footer=true que não estejam nos grupos
  const extraFooterPages = (pages || []).filter(
    (page) => page.show_in_footer && !existingUrls.has(`/${page.slug}/`)
  );

  const normalizedGroups = groups.map((group) => ({
    title: group.title,
    links: [...(group.links || [])],
  }));

  if (extraFooterPages.length > 0) {
    const targetGroup =
      normalizedGroups.find((g) => /legal|confianza|institucional/i.test(g.title)) ||
      normalizedGroups[normalizedGroups.length - 1];

    if (targetGroup) {
      for (const page of extraFooterPages) {
        targetGroup.links.push({
          label: page.title || page.h1,
          url: `/${page.slug}/`,
        });
      }
    } else {
      normalizedGroups.push({
        title: 'Información',
        links: extraFooterPages.map((page) => ({
          label: page.title || page.h1,
          url: `/${page.slug}/`,
        })),
      });
    }
  }

  const groupsHtml = normalizedGroups
    .map((group) => {
      const linksHtml = (group.links || [])
        .map(
          (link) => `
          <li>
            <a class="site-footer__link" href="${escapeAttr(link.url)}">${escapeHtml(link.label)}</a>
          </li>`
        )
        .join('');

      return `
        <div class="site-footer__col">
          <h2 class="site-footer__heading">${escapeHtml(group.title)}</h2>
          <ul class="site-footer__list">
            ${linksHtml}
          </ul>
        </div>`;
    })
    .join('');

  const helplineHtml = site.responsible_gambling_helpline
    ? `<p class="site-footer__helpline"><strong>Línea de ayuda en México:</strong> ${escapeHtml(site.responsible_gambling_helpline)}</p>`
    : '';

  const year = new Date().getFullYear();

  return `
<footer class="site-footer">
  <div class="container">
    <div class="site-footer__responsible" role="note" aria-label="Aviso de Juego Responsable">
      <span class="age-badge" aria-label="Solo para mayores de 18 años">+18</span>
      <div class="site-footer__responsible-body">
        <p class="site-footer__age-text"><strong>${escapeHtml(site.age_notice_text)}</strong></p>
        <p class="site-footer__rg-text">${escapeHtml(site.responsible_gambling_text)}</p>
        ${helplineHtml}
      </div>
    </div>

    <div class="site-footer__grid">
      <div class="site-footer__brand">
        <a class="site-footer__logo-link" href="/">
          <img
            src="${escapeAttr(site.logo || '/images/logo.svg')}"
            alt="${escapeAttr(site.site_name)}"
            width="150"
            height="34"
            loading="lazy"
            decoding="async"
          />
        </a>
        <p class="site-footer__legal">${escapeHtml(site.footer_legal_text)}</p>
        ${
          site.contact_email
            ? `<p class="site-footer__contact">Contacto editorial: <a href="mailto:${escapeAttr(site.contact_email)}">${escapeHtml(site.contact_email)}</a></p>`
            : ''
        }
      </div>
      ${groupsHtml}
    </div>

    <div class="site-footer__bottom">
      <p>&copy; ${year} ${escapeHtml(site.site_name)}. Contenido informativo para residentes en México (${escapeHtml(site.locale || 'es-MX')}). Apostar conlleva riesgo financiero.</p>
    </div>
  </div>
</footer>`;
}