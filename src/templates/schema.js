/**
 * Gerador de dados estruturados JSON-LD válidos para SEO técnico.
 * - Home: Organization + WebSite (+ FAQPage quando houver FAQ)
 * - Páginas internas: Article / Review / WebPage + BreadcrumbList (+ FAQPage quando houver FAQ)
 */

import { safeJsonLd, toAbsoluteUrl } from './escape.js';

/**
 * Normaliza data para ISO YYYY-MM-DD.
 * @param {string | Date | undefined} value
 * @param {string} fallback
 * @returns {string}
 */
function isoDate(value, fallback) {
  if (!value) return fallback;
  const d = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(d.getTime())) return fallback;
  return d.toISOString().slice(0, 10);
}

/**
 * Cria o nó Organization reutilizável no @graph.
 * @param {object} site
 */
function buildOrganizationNode(site) {
  const base = site.site_url.replace(/\/+$/, '');
  const node = {
    '@type': 'Organization',
    '@id': `${base}/#organization`,
    name: site.site_name,
    url: `${base}/`,
    logo: {
      '@type': 'ImageObject',
      url: toAbsoluteUrl(site.logo || '/images/logo.svg', base),
    },
  };

  if (site.contact_email) {
    node.contactPoint = {
      '@type': 'ContactPoint',
      email: site.contact_email,
      contactType: 'customer support',
      availableLanguage: ['es-MX'],
    };
  }

  return node;
}

/**
 * Cria o nó WebSite reutilizável no @graph.
 * @param {object} site
 */
function buildWebSiteNode(site) {
  const base = site.site_url.replace(/\/+$/, '');
  return {
    '@type': 'WebSite',
    '@id': `${base}/#website`,
    url: `${base}/`,
    name: site.site_name,
    inLanguage: site.locale || 'es-MX',
    publisher: {
      '@id': `${base}/#organization`,
    },
  };
}

/**
 * Cria o nó FAQPage quando existir uma lista válida de perguntas e respostas.
 * @param {Array<{ question: string, answer: string }>} faq
 * @param {string} canonicalUrl
 */
function buildFaqNode(faq, canonicalUrl) {
  if (!Array.isArray(faq) || faq.length === 0) return null;

  const validItems = faq.filter((item) => item && item.question && item.answer);
  if (validItems.length === 0) return null;

  return {
    '@type': 'FAQPage',
    '@id': `${canonicalUrl}#faq`,
    mainEntity: validItems.map((item) => ({
      '@type': 'Question',
      name: String(item.question).trim(),
      acceptedAnswer: {
        '@type': 'Answer',
        text: String(item.answer).trim(),
      },
    })),
  };
}

/**
 * Cria o nó BreadcrumbList para páginas internas.
 * @param {Array<{ label: string, url: string }>} items
 * @param {string} siteUrl
 * @param {string} canonicalUrl
 */
function buildBreadcrumbNode(items, siteUrl, canonicalUrl) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl}#breadcrumb`,
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.label,
      item: toAbsoluteUrl(item.url, siteUrl),
    })),
  };
}

/**
 * Renderiza o bloco JSON-LD da Home (Organization + WebSite + FAQPage opcional).
 * @param {{ site: object, home: object }} params
 * @returns {string}
 */
export function renderHomeSchema({ site, home }) {
  const base = site.site_url.replace(/\/+$/, '');
  const canonicalUrl = `${base}/`;

  const graph = [buildOrganizationNode(site), buildWebSiteNode(site)];

  const faqNode = buildFaqNode(home?.faq, canonicalUrl);
  if (faqNode) {
    graph.push(faqNode);
  }

  const payload = {
    '@context': 'https://schema.org',
    '@graph': graph,
  };

  return `<script type="application/ld+json">${safeJsonLd(payload)}</script>`;
}

/**
 * Renderiza o bloco JSON-LD das páginas internas (Article/Review/WebPage + BreadcrumbList + FAQPage).
 * @param {{ site: object, page: object, breadcrumbs: Array<{ label: string, url: string }>, featuredBrand?: object | null, buildDate: string }} params
 * @returns {string}
 */
export function renderPageSchema({ site, page, breadcrumbs, featuredBrand, buildDate }) {
  const base = site.site_url.replace(/\/+$/, '');
  const canonicalUrl = `${base}/${page.slug}/`;
  const schemaType = page.schema_type || 'Article';
  const imageUrl = toAbsoluteUrl(page.hero_image || site.og_default_image || '/images/og-default.svg', base);
  const datePublished = isoDate(page.published_at, buildDate);
  const dateModified = isoDate(page.updated_at || page.published_at, buildDate);

  const graph = [buildOrganizationNode(site), buildWebSiteNode(site)];

  const breadcrumbNode = buildBreadcrumbNode(breadcrumbs, base, canonicalUrl);
  if (breadcrumbNode) {
    graph.push(breadcrumbNode);
  }

  if (schemaType === 'Review') {
    const reviewNode = {
      '@type': 'Review',
      '@id': `${canonicalUrl}#review`,
      name: page.h1 || page.title,
      headline: page.h1 || page.title,
      description: page.meta_description,
      inLanguage: site.locale || 'es-MX',
      datePublished,
      dateModified,
      image: imageUrl,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      author: {
        '@id': `${base}/#organization`,
      },
      publisher: {
        '@id': `${base}/#organization`,
      },
    };

    if (featuredBrand) {
      reviewNode.itemReviewed = {
        '@type': 'Organization',
        name: featuredBrand.name,
        logo: toAbsoluteUrl(featuredBrand.logo, base),
      };

      if (typeof featuredBrand.rating === 'number' && !Number.isNaN(featuredBrand.rating)) {
        reviewNode.reviewRating = {
          '@type': 'Rating',
          ratingValue: String(featuredBrand.rating),
          bestRating: '5',
          worstRating: '0',
        };
      }
    }

    graph.push(reviewNode);
  } else if (schemaType === 'WebPage') {
    graph.push({
      '@type': 'WebPage',
      '@id': canonicalUrl,
      url: canonicalUrl,
      name: page.h1 || page.title,
      description: page.meta_description,
      inLanguage: site.locale || 'es-MX',
      datePublished,
      dateModified,
      isPartOf: {
        '@id': `${base}/#website`,
      },
      breadcrumb: breadcrumbNode ? { '@id': `${canonicalUrl}#breadcrumb` } : undefined,
    });
  } else {
    // Article (padrão para guias de pagamento e app)
    graph.push({
      '@type': 'Article',
      '@id': `${canonicalUrl}#article`,
      headline: page.h1 || page.title,
      description: page.meta_description,
      inLanguage: site.locale || 'es-MX',
      datePublished,
      dateModified,
      image: imageUrl,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      author: {
        '@id': `${base}/#organization`,
      },
      publisher: {
        '@id': `${base}/#organization`,
      },
    });
  }

  const faqNode = buildFaqNode(page.faq, canonicalUrl);
  if (faqNode) {
    graph.push(faqNode);
  }

  const payload = {
    '@context': 'https://schema.org',
    '@graph': graph,
  };

  return `<script type="application/ld+json">${safeJsonLd(payload)}</script>`;
}