/**
 * Rodapé global estilo Portal de Notícias.
 */

import { escapeHtml, escapeAttr } from './escape.js';

export function renderFooter({ site, navigation, pages }) {
  const groups = Array.isArray(navigation?.footer_groups) ? navigation.footer_groups : [];
  const existingUrls = new Set();
  
  for (const group of groups) {
    for (const link of group.links || []) existingUrls.add(link.url);
  }

  const extraFooterPages = (pages || []).filter(
    (page) => page.show_in_footer && !existingUrls.has(`/${page.slug}/`)
  );

  const normalizedGroups = groups.map((g) => ({ title: g.title, links: [...(g.links || [])] }));

  if (extraFooterPages.length > 0) {
    const targetGroup = normalizedGroups.find((g) => /legal|confianza/i.test(g.title)) || normalizedGroups[normalizedGroups.length - 1];
    if (targetGroup) {
      for (const page of extraFooterPages) targetGroup.links.push({ label: page.title || page.h1, url: `/${page.slug}/` });
    } else {
      normalizedGroups.push({ title: 'Legal', links: extraFooterPages.map((p) => ({ label: p.title || p.h1, url: `/${p.slug}/` })) });
    }
  }

  const groupsHtml = normalizedGroups.map((group) => {
    const linksHtml = (group.links || []).map((link) => `<li><a class="site-footer__link" href="${escapeAttr(link.url)}">${escapeHtml(link.label)}</a></li>`).join('');
    return `<div class="site-footer__col"><h2 class="site-footer__heading" style="text-transform: uppercase;">${escapeHtml(group.title)}</h2><ul class="site-footer__list">${linksHtml}</ul></div>`;
  }).join('');

  return `
<footer class="site-footer">
  <div class="container">
    <div class="site-footer__responsible" role="note" style="border-left: 4px solid var(--color-accent); background: #1a1a1a; padding: 1.5rem; margin-bottom: 2rem;">
      <div style="display: flex; gap: 1rem; align-items: flex-start;">
        <span class="pill-tag" style="font-size: 1rem;">+18</span>
        <div>
          <p style="margin-bottom: 0.5rem; color: #fff; font-weight: 700; text-transform: uppercase;">${escapeHtml(site.age_notice_text)}</p>
          <p style="margin-bottom: 0;">${escapeHtml(site.responsible_gambling_text)}</p>
        </div>
      </div>
    </div>

    <div class="site-footer__grid">
      <div class="site-footer__brand">
        <a href="/" style="display: block; margin-bottom: 1rem;">
          <img src="${escapeAttr(site.logo || '/images/logo.svg')}" alt="${escapeAttr(site.site_name)}" width="160" height="36" loading="lazy" decoding="async" />
        </a>
        <p class="site-footer__legal">${escapeHtml(site.footer_legal_text)}</p>
        ${site.contact_email ? `<p class="site-footer__contact" style="font-weight: 700; color: #fff;">Contacto: <a href="mailto:${escapeAttr(site.contact_email)}">${escapeHtml(site.contact_email)}</a></p>` : ''}
      </div>
      ${groupsHtml}
    </div>

    <div class="site-footer__bottom" style="border-top: 1px solid #333; margin-top: 2rem; padding-top: 1rem;">
      <p style="text-transform: uppercase; font-size: 0.7rem; font-weight: 700;">&copy; ${new Date().getFullYear()} ${escapeHtml(site.site_name)}. Todos los derechos reservados. Portal informativo México (${escapeHtml(site.locale || 'es-MX')}).</p>
    </div>
  </div>
</footer>`;
}