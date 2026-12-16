/**
 * Validação estrita do conteúdo, regras de negócio e artefatos SEO.
 * Qualquer violação lança um erro descritivo em português e interrompe o build.
 */

const VALID_PILLARS = new Set(['pagos', 'resena-bonos', 'app', 'institucional']);
const VALID_SCHEMAS = new Set(['Article', 'Review', 'WebPage']);

/**
 * Verifica se uma string é uma URL HTTP/HTTPS válida.
 * @param {string} value
 * @returns {boolean}
 */
function isValidHttpUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Valida as configurações globais, as 5 marcas e todas as páginas.
 * @param {{ site: object, navigation: object, home: object, brands: object[], pages: object[], envSiteUrl?: string }} data
 * @returns {{ warnings: string[] }}
 */
export function validateContent({ site, navigation, home, brands, pages, envSiteUrl }) {
  const errors = [];
  const warnings = [];

  // 0. Aviso sobre SITE_URL no ambiente
  if (!envSiteUrl || !envSiteUrl.trim()) {
    warnings.push(
      'AVISO: A variável de ambiente SITE_URL não está definida. ' +
        `Usando fallback "${site?.site_url || '(vazio)'}" de content/settings/site.json.`
    );
  }

  // 1. Validação de site.json
  if (!site || typeof site !== 'object') {
    errors.push('Configuração ausente: content/settings/site.json não pôde ser lido.');
  } else {
    if (!site.site_name || !String(site.site_name).trim()) {
      errors.push('content/settings/site.json: o campo "site_name" é obrigatório.');
    }
    const effectiveSiteUrl = (envSiteUrl && envSiteUrl.trim()) || site.site_url;
    if (!isValidHttpUrl(effectiveSiteUrl)) {
      errors.push(
        `URL do site inválida ("${effectiveSiteUrl || ''}"). Defina SITE_URL ou site_url em content/settings/site.json com https://.`
      );
    }
    if (!site.affiliate_disclosure_short || !String(site.affiliate_disclosure_short).trim()) {
      errors.push(
        'content/settings/site.json: o campo "affiliate_disclosure_short" é obrigatório (aviso de afiliação acima da tabela).'
      );
    }
  }

  // 2. Validação básica de navigation.json e home.json
  if (!navigation || !Array.isArray(navigation.header_links)) {
    errors.push('content/settings/navigation.json: "header_links" deve ser uma lista.');
  }
  if (!home || !home.hero_title || !home.meta_title || !home.meta_description) {
    errors.push(
      'content/settings/home.json: os campos "hero_title", "meta_title" e "meta_description" são obrigatórios.'
    );
  }

  // 3. Regra crítica das EXATAMENTE 5 marcas
  if (!Array.isArray(brands) || brands.length !== 5) {
    errors.push(
      `Regra violada: devem existir EXATAMENTE 5 marcas em content/brands/. Encontradas: ${Array.isArray(brands) ? brands.length : 0}.`
    );
  }

  const seenRanks = new Set();
  const seenBrandSlugs = new Set();

  for (const brand of brands || []) {
    const label = brand._file || brand.name || '(marca sem nome)';

    if (!brand.name || !String(brand.name).trim()) {
      errors.push(`Marca ${label}: campo "name" é obrigatório.`);
    }

    if (!brand.slug || !/^[a-z0-9-]+$/.test(brand.slug)) {
      errors.push(
        `Marca ${label}: campo "slug" inválido ("${brand.slug || ''}"). Use apenas letras minúsculas, números e hífens.`
      );
    } else if (seenBrandSlugs.has(brand.slug)) {
      errors.push(`Marca ${label}: slug duplicado "${brand.slug}".`);
    } else {
      seenBrandSlugs.add(brand.slug);
    }

    const rank = Number(brand.rank);
    if (!Number.isInteger(rank) || rank < 1 || rank > 5) {
      errors.push(`Marca ${label}: "rank" deve ser um número inteiro entre 1 e 5 (atual: ${brand.rank}).`);
    } else if (seenRanks.has(rank)) {
      errors.push(`Marca ${label}: posição de ranking duplicada (rank ${rank}). Os ranks devem ser 1 a 5 sem repetição.`);
    } else {
      seenRanks.add(rank);
    }

    // Regra de afiliação por posição no ranking
    if (rank === 1) {
      if (brand.is_affiliate !== true) {
        errors.push(
          `Marca ${label} (rank 1): a 1ª posição DEVE ter is_affiliate=true.`
        );
      }
      if (!isValidHttpUrl(brand.affiliate_url)) {
        errors.push(
          `Marca ${label} (rank 1): a 1ª posição DEVE ter "affiliate_url" preenchida com uma URL http(s) válida.`
        );
      }
    } else if (rank >= 2 && rank <= 5) {
      if (brand.is_affiliate !== false) {
        errors.push(
          `Marca ${label} (rank ${rank}): as posições 2 a 5 DEVEM ter is_affiliate=false (sem afiliação).`
        );
      }
      if (!isValidHttpUrl(brand.direct_url)) {
        errors.push(
          `Marca ${label} (rank ${rank}): as posições 2 a 5 DEVEM ter "direct_url" preenchida com uma URL http(s) válida.`
        );
      }
      if (brand.affiliate_url && String(brand.affiliate_url).trim() !== '') {
        warnings.push(
          `AVISO: Marca ${label} (rank ${rank}) possui "affiliate_url" preenchida, mas será ignorada pois is_affiliate=false.`
        );
      }
    }
  }

  // Confirma cobertura exata dos ranks 1..5
  for (let expectedRank = 1; expectedRank <= 5; expectedRank++) {
    if (!seenRanks.has(expectedRank)) {
      errors.push(
        `Ranking incompleto: falta uma marca com rank=${expectedRank}. Os ranks devem cobrir 1, 2, 3, 4 e 5 sem repetição.`
      );
    }
  }

  // 4. Validação das páginas
  const seenPageSlugs = new Set();

  for (const page of pages || []) {
    const label = page._file || page.slug || '(página sem nome)';

    if (!page.slug || !/^[a-z0-9-]+$/.test(page.slug)) {
      errors.push(`Página ${label}: slug inválido ("${page.slug || ''}").`);
    } else if (seenPageSlugs.has(page.slug)) {
      errors.push(`Página ${label}: slug duplicado "${page.slug}".`);
    } else {
      seenPageSlugs.add(page.slug);
    }

    if (!page.meta_title || !String(page.meta_title).trim()) {
      errors.push(`Página ${label}: campo obrigatório "meta_title" ausente.`);
    } else if (String(page.meta_title).trim().length > 60) {
      warnings.push(
        `AVISO: Página ${label} tem meta_title com ${String(page.meta_title).trim().length} caracteres (recomendado máx. 60).`
      );
    }

    if (!page.meta_description || !String(page.meta_description).trim()) {
      errors.push(`Página ${label}: campo obrigatório "meta_description" ausente.`);
    } else if (String(page.meta_description).trim().length > 155) {
      warnings.push(
        `AVISO: Página ${label} tem meta_description com ${String(page.meta_description).trim().length} caracteres (recomendado máx. 155).`
      );
    }

    if (!page.h1 || !String(page.h1).trim()) {
      errors.push(`Página ${label}: campo obrigatório "h1" ausente.`);
    }

    if (page.pillar && !VALID_PILLARS.has(page.pillar)) {
      errors.push(
        `Página ${label}: pilar inválido "${page.pillar}". Valores aceitos: ${[...VALID_PILLARS].join(', ')}.`
      );
    }

    if (page.schema_type && !VALID_SCHEMAS.has(page.schema_type)) {
      errors.push(
        `Página ${label}: schema_type inválido "${page.schema_type}". Valores aceitos: ${[...VALID_SCHEMAS].join(', ')}.`
      );
    }

    if (page.featured_brand && !seenBrandSlugs.has(page.featured_brand)) {
      errors.push(
        `Página ${label}: featured_brand "${page.featured_brand}" não corresponde a nenhuma marca em content/brands/.`
      );
    }
  }

  if (errors.length > 0) {
    const formatted = errors.map((err, idx) => `  ${idx + 1}. ${err}`).join('\n');
    throw new Error(`\n[ERRO DE VALIDAÇÃO DO CONTEÚDO]\n${formatted}\n`);
  }

  return { warnings };
}

/**
 * Valida os artefatos de SEO gerados (sitemap.xml e robots.txt).
 * @param {{ entries: Array<{ loc: string }>, pages: object[], robotsTxt: string, isPreview: boolean, siteUrl: string }} params
 */
export function validateSeoArtifacts({ entries, pages, robotsTxt, isPreview, siteUrl }) {
  const errors = [];
  const seenUrls = new Set();

  // Monta conjunto de URLs noindex para garantir exclusão do sitemap
  const normalizedBase = siteUrl.replace(/\/+$/, '');
  const noindexUrls = new Set(
    pages
      .filter((page) => Boolean(page.noindex))
      .map((page) => `${normalizedBase}/${page.slug}/`)
  );

  for (const entry of entries) {
    const loc = entry.loc;

    if (!loc.endsWith('/')) {
      errors.push(`Sitemap inválido: URL sem barra final encontrada: "${loc}".`);
    }

    if (seenUrls.has(loc)) {
      errors.push(`Sitemap inválido: URL duplicada encontrada: "${loc}".`);
    } else {
      seenUrls.add(loc);
    }

    if (noindexUrls.has(loc)) {
      errors.push(`Sitemap inválido: página marcada como noindex apareceu no sitemap: "${loc}".`);
    }

    if (loc.includes('/admin/') || loc.includes('/go/') || loc.endsWith('/404.html')) {
      errors.push(`Sitemap inválido: rota proibida apareceu no sitemap: "${loc}".`);
    }
  }

  // Validação do robots.txt
  if (!robotsTxt || typeof robotsTxt !== 'string') {
    errors.push('robots.txt inválido: conteúdo vazio.');
  } else if (isPreview) {
    if (!/^Disallow:\s*\/\s*$/m.test(robotsTxt)) {
      errors.push('robots.txt de preview inválido: deve conter "Disallow: /" para impedir indexação.');
    }
  } else {
    if (!/^Sitemap:\s*https?:\/\/.+\/sitemap\.xml\s*$/m.test(robotsTxt)) {
      errors.push('robots.txt inválido: linha "Sitemap: <URL>/sitemap.xml" não encontrada.');
    }
    if (!/^Disallow:\s*\/admin\/\s*$/m.test(robotsTxt)) {
      errors.push('robots.txt inválido: deve bloquear /admin/.');
    }
    if (!/^Disallow:\s*\/go\/\s*$/m.test(robotsTxt)) {
      errors.push('robots.txt inválido: deve bloquear /go/.');
    }
  }

  if (errors.length > 0) {
    const formatted = errors.map((err, idx) => `  ${idx + 1}. ${err}`).join('\n');
    throw new Error(`\n[ERRO DE VALIDAÇÃO DE SEO]\n${formatted}\n`);
  }
}