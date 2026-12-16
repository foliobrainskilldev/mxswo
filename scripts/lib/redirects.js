/**
 * Gerador do arquivo `_redirects` para o Cloudflare Pages.
 * Garante que links de afiliado sempre passem por `/go/<slug>` via redirecionamento 302.
 */

/**
 * Gera o conteúdo do arquivo `_redirects` a partir das marcas cadastradas.
 * @param {object[]} brands
 * @returns {string}
 */
export function generateRedirects(brands) {
  const lines = [
    '# Redirecionamentos de afiliados gerados automaticamente pelo build.',
    '# Não edite manualmente em /dist; altere os arquivos em content/brands/.',
    '',
  ];

  const affiliateBrands = brands.filter(
    (brand) => brand.is_affiliate === true && brand.affiliate_url && String(brand.affiliate_url).trim()
  );

  for (const brand of affiliateBrands) {
    const slug = String(brand.slug).trim();
    const target = String(brand.affiliate_url).trim();
    lines.push(`/go/${slug} ${target} 302`);
    lines.push(`/go/${slug}/ ${target} 302`);
  }

  lines.push('');
  return lines.join('\n');
}