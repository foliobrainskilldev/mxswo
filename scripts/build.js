/**
 * Gerador Estático Principal (Node.js ES Modules).
 *
 * Modos de execução:
 *   - `npm run build`    -> valida tudo e gera /dist pronto para o Cloudflare Pages
 *   - `npm run validate` -> executa com `--validate-only` (apenas validações, sem escrever em /dist)
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

import { validateContent, validateSeoArtifacts } from './lib/validate.js';
import { renderMarkdown } from './lib/markdown.js';
import { minifyCss, minifyJs } from './lib/minify.js';
import { contentHash } from './lib/hash.js';
import { buildSitemapEntries, generateSitemapFiles, generateRobotsTxt } from './lib/sitemap.js';
import { generateRedirects } from './lib/redirects.js';

import { renderHomePage } from '../src/templates/home.js';
import { renderContentPage } from '../src/templates/page.js';
import { renderNotFoundPage } from '../src/templates/not-found.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const CONTENT_DIR = path.join(ROOT_DIR, 'content');
const SRC_DIR = path.join(ROOT_DIR, 'src');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const ADMIN_DIR = path.join(ROOT_DIR, 'admin');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

// CSS dividido em crítico (inline no <head>) e secundário (arquivo com hash e cache imutável)
const CRITICAL_CSS_FILES = ['base.css', 'layout.css'];
const DEFERRED_CSS_FILES = ['components.css', 'table.css', 'utilities.css'];

/**
 * Lê e interpreta um arquivo JSON com mensagem de erro clara.
 * @param {string} filePath
 */
async function readJsonFile(filePath) {
  const raw = await fs.readFile(filePath, 'utf-8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`JSON inválido em ${path.relative(ROOT_DIR, filePath)}: ${err.message}`);
  }
}

/**
 * Copia um diretório recursivamente (se existir).
 * @param {string} src
 * @param {string} dest
 */
async function copyDir(src, dest) {
  try {
    await fs.access(src);
  } catch {
    return;
  }

  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDir(srcPath, destPath);
    } else if (entry.isFile()) {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

/**
 * Lê todas as marcas de content/brands/*.json e ordena por rank.
 */
async function loadBrands() {
  const brandsDir = path.join(CONTENT_DIR, 'brands');
  const entries = await fs.readdir(brandsDir, { withFileTypes: true });
  const jsonFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => entry.name)
    .sort();

  const brands = [];
  for (const filename of jsonFiles) {
    const fullPath = path.join(brandsDir, filename);
    const data = await readJsonFile(fullPath);
    brands.push({
      ...data,
      _file: `content/brands/${filename}`,
    });
  }

  brands.sort((a, b) => Number(a.rank) - Number(b.rank));
  return brands;
}

/**
 * Lê todas as páginas de content/pages/*.md usando gray-matter.
 */
async function loadPages() {
  const pagesDir = path.join(CONTENT_DIR, 'pages');
  const entries = await fs.readdir(pagesDir, { withFileTypes: true });
  const mdFiles = entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
    .map((entry) => entry.name)
    .sort();

  const pages = [];
  for (const filename of mdFiles) {
    const fullPath = path.join(pagesDir, filename);
    const raw = await fs.readFile(fullPath, 'utf-8');
    const parsed = matter(raw);
    const slug = filename.replace(/\.md$/i, '');

    pages.push({
      ...parsed.data,
      slug,
      body: parsed.content,
      _file: `content/pages/${filename}`,
    });
  }

  return pages;
}

/**
 * Compila CSS crítico inline, CSS externo minificado com hash e JS minificado com hash.
 */
async function compileAssets() {
  const cssDir = path.join(SRC_DIR, 'css');

  const criticalChunks = [];
  for (const file of CRITICAL_CSS_FILES) {
    criticalChunks.push(await fs.readFile(path.join(cssDir, file), 'utf-8'));
  }
  const criticalCss = minifyCss(criticalChunks.join('\n'));

  const deferredChunks = [];
  for (const file of DEFERRED_CSS_FILES) {
    deferredChunks.push(await fs.readFile(path.join(cssDir, file), 'utf-8'));
  }
  const mainCss = minifyCss(deferredChunks.join('\n'));
  const cssHash = contentHash(mainCss);
  const cssFileName = `styles.${cssHash}.css`;

  const rawJs = await fs.readFile(path.join(SRC_DIR, 'js', 'main.js'), 'utf-8');
  const mainJs = minifyJs(rawJs);
  const jsHash = contentHash(mainJs);
  const jsFileName = `main.${jsHash}.js`;

  return {
    criticalCss,
    mainCss,
    cssFileName,
    cssPublicPath: `/assets/${cssFileName}`,
    mainJs,
    jsFileName,
    jsPublicPath: `/assets/${jsFileName}`,
  };
}

/**
 * Injeta `X-Robots-Tag: noindex, nofollow` global em dist/_headers quando em ambiente de preview.
 * @param {string} headersContent
 * @returns {string}
 */
function addPreviewNoindexHeader(headersContent) {
  const previewBlock = [
    '# Proteção automática de preview (branch diferente de main)',
    '/*',
    '  X-Robots-Tag: noindex, nofollow',
    '',
  ].join('\n');

  return `${previewBlock}\n${headersContent}`;
}

/**
 * Executa o build completo ou apenas a validação (`validateOnly = true`).
 * @param {{ validateOnly?: boolean }} [options]
 */
export async function build({ validateOnly = false } = {}) {
  const startedAt = Date.now();
  const buildDate = new Date().toISOString().slice(0, 10);

  // Detecta ambiente de preview no Cloudflare Pages (branch != main)
  const cfBranch = (process.env.CF_PAGES_BRANCH || '').trim();
  const isPreview = Boolean(cfBranch && cfBranch !== 'main');
  const envSiteUrl = process.env.SITE_URL || '';

  // 1. Leitura de configurações, marcas e páginas
  const [site, navigation, home, brands, rawPages] = await Promise.all([
    readJsonFile(path.join(CONTENT_DIR, 'settings', 'site.json')),
    readJsonFile(path.join(CONTENT_DIR, 'settings', 'navigation.json')),
    readJsonFile(path.join(CONTENT_DIR, 'settings', 'home.json')),
    loadBrands(),
    loadPages(),
  ]);

  // 2. Validação rigorosa de conteúdo e regras de negócio
  const { warnings } = validateContent({
    site,
    navigation,
    home,
    brands,
    pages: rawPages,
    envSiteUrl,
  });

  for (const warning of warnings) {
    console.warn(`⚠️  ${warning}`);
  }

  // URL base efetiva (sem barra final)
  const siteUrl = ((envSiteUrl && envSiteUrl.trim()) || site.site_url).replace(/\/+$/, '');
  const resolvedSite = { ...site, site_url: siteUrl };

  // 3. Geração em memória do sitemap e robots.txt + validação SEO
  const sitemapEntries = buildSitemapEntries({
    siteUrl,
    home,
    pages: rawPages,
    buildDate,
    locale: resolvedSite.locale || 'es-MX',
  });

  const sitemapFiles = generateSitemapFiles({
    siteUrl,
    entries: sitemapEntries,
    buildDate,
  });

  const robotsTxt = generateRobotsTxt({ siteUrl, isPreview });

  validateSeoArtifacts({
    entries: sitemapEntries,
    pages: rawPages,
    robotsTxt,
    isPreview,
    siteUrl,
  });

  if (validateOnly) {
    const elapsed = Date.now() - startedAt;
    console.log(
      `✅ Validação concluída com sucesso em ${elapsed}ms ` +
        `(${brands.length} marcas, ${rawPages.length} páginas, ${sitemapEntries.length} URLs no sitemap).`
    );
    return;
  }

  // 4. Converte Markdown e gera sumário (TOC) de cada página
  const pages = rawPages.map((page) => {
    const { html, toc } = renderMarkdown(page.body);
    return {
      ...page,
      contentHtml: html,
      toc,
    };
  });

  // 5. Compila CSS e JS com hash
  const assets = await compileAssets();

  // 6. Limpa /dist e recria estrutura
  await fs.rm(DIST_DIR, { recursive: true, force: true });
  await fs.mkdir(path.join(DIST_DIR, 'assets'), { recursive: true });

  // 7. Copia /public e /admin para /dist
  await copyDir(PUBLIC_DIR, DIST_DIR);
  await copyDir(ADMIN_DIR, path.join(DIST_DIR, 'admin'));

  // 8. Grava assets minificados com hash
  await Promise.all([
    fs.writeFile(path.join(DIST_DIR, 'assets', assets.cssFileName), assets.mainCss, 'utf-8'),
    fs.writeFile(path.join(DIST_DIR, 'assets', assets.jsFileName), assets.mainJs, 'utf-8'),
  ]);

  const sharedContext = {
    site: resolvedSite,
    navigation,
    brands,
    pages,
    assets,
    buildDate,
    isPreview,
  };

  // 9. Renderiza Home -> dist/index.html
  const homeHtml = renderHomePage({ ...sharedContext, home });
  await fs.writeFile(path.join(DIST_DIR, 'index.html'), homeHtml, 'utf-8');

  // 10. Renderiza páginas internas -> dist/<slug>/index.html
  for (const page of pages) {
    const pageDir = path.join(DIST_DIR, page.slug);
    await fs.mkdir(pageDir, { recursive: true });
    const pageHtml = renderContentPage({ ...sharedContext, page });
    await fs.writeFile(path.join(pageDir, 'index.html'), pageHtml, 'utf-8');
  }

  // 11. Renderiza 404.html
  const notFoundHtml = renderNotFoundPage(sharedContext);
  await fs.writeFile(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf-8');

  // 12. Grava _redirects (links de afiliado /go/<slug> 302)
  const redirectsContent = generateRedirects(brands);
  await fs.writeFile(path.join(DIST_DIR, '_redirects'), redirectsContent, 'utf-8');

  // 13. Grava sitemap(s) e robots.txt (sobrescreve public/robots.txt)
  for (const file of sitemapFiles) {
    await fs.writeFile(path.join(DIST_DIR, file.filename), file.content, 'utf-8');
  }
  await fs.writeFile(path.join(DIST_DIR, 'robots.txt'), robotsTxt, 'utf-8');

  // 14. Em ambiente de preview, adiciona X-Robots-Tag: noindex, nofollow no _headers
  if (isPreview) {
    const headersPath = path.join(DIST_DIR, '_headers');
    let existingHeaders = '';
    try {
      existingHeaders = await fs.readFile(headersPath, 'utf-8');
    } catch {
      existingHeaders = '';
    }
    await fs.writeFile(headersPath, addPreviewNoindexHeader(existingHeaders), 'utf-8');
  }

  const elapsed = Date.now() - startedAt;
  const modeLabel = isPreview ? `PREVIEW (branch: ${cfBranch})` : 'PRODUÇÃO';
  console.log(
    `✅ Build [${modeLabel}] concluído em ${elapsed}ms\n` +
      `   • Site URL: ${siteUrl}\n` +
      `   • Marcas: ${brands.length} (1 afiliada + 4 diretas)\n` +
      `   • Páginas geradas: ${pages.length + 1} (+ 404.html)\n` +
      `   • URLs no sitemap: ${sitemapEntries.length}\n` +
      `   • Assets: ${assets.cssPublicPath}, ${assets.jsPublicPath}`
  );
}

// Executa quando invocado diretamente via CLI
const isDirectExecution = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectExecution) {
  const validateOnly = process.argv.includes('--validate-only');
  build({ validateOnly }).catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  });
}