/**
 * Servidor de desenvolvimento local com watch e rebuild automático.
 * Simula também os redirecionamentos `/go/<slug>` do arquivo `dist/_redirects`.
 */

import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './build.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const PORT = Number(process.env.PORT) || 4321;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.yml': 'application/yaml; charset=utf-8',
  '.yaml': 'application/yaml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

let redirectMap = new Map();
let isBuilding = false;
let pendingRebuild = false;

/**
 * Carrega as regras de redirecionamento geradas em dist/_redirects.
 */
async function loadLocalRedirects() {
  const map = new Map();
  try {
    const raw = await fsp.readFile(path.join(DIST_DIR, '_redirects'), 'utf-8');
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const parts = trimmed.split(/\s+/);
      if (parts.length >= 2) {
        const [from, to, code] = parts;
        map.set(from, { to, status: Number(code) || 302 });
      }
    }
  } catch {
    // Sem arquivo _redirects
  }
  redirectMap = map;
}

/**
 * Dispara o build de forma segura (enfileira caso já esteja compilando).
 */
async function runBuild(reason = 'inicial') {
  if (isBuilding) {
    pendingRebuild = true;
    return;
  }

  isBuilding = true;
  console.log(`\n🔄 Executando build (${reason})...`);
  try {
    await build();
    await loadLocalRedirects();
  } catch (err) {
    console.error('❌ Erro durante o build (servidor continua ativo):');
    console.error(err.message || err);
  } finally {
    isBuilding = false;
    if (pendingRebuild) {
      pendingRebuild = false;
      runBuild('alteração pendente');
    }
  }
}

/**
 * Lista recursivamente diretórios para configurar fs.watch compatível com qualquer SO.
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
async function collectDirs(dir) {
  const dirs = [];
  try {
    const stat = await fsp.stat(dir);
    if (!stat.isDirectory()) return dirs;
    dirs.push(dir);
    const entries = await fsp.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        dirs.push(...(await collectDirs(path.join(dir, entry.name))));
      }
    }
  } catch {
    // Ignora diretório ausente
  }
  return dirs;
}

/**
 * Observa alterações em content/, src/, public/ e admin/ com debounce.
 */
async function startWatchers() {
  const roots = ['content', 'src', 'public', 'admin'].map((d) => path.join(ROOT_DIR, d));
  const allDirs = [];
  for (const root of roots) {
    allDirs.push(...(await collectDirs(root)));
  }

  let debounceTimer = null;
  const trigger = (filename) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      runBuild(`arquivo alterado: ${filename || 'desconhecido'}`);
    }, 180);
  };

  for (const dir of allDirs) {
    fs.watch(dir, (_, filename) => {
      if (filename) trigger(path.relative(ROOT_DIR, path.join(dir, filename)));
    });
  }

  console.log(`👀 Observando ${allDirs.length} pastas para rebuild automático...`);
}

/**
 * Resolve uma rota HTTP para o arquivo correspondente em dist/.
 * @param {string} pathname
 */
async function resolveDistFile(pathname) {
  const cleanPath = decodeURIComponent(pathname).replace(/\0/g, '');
  const safePath = path.normalize(cleanPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(DIST_DIR, safePath);

  if (!fullPath.startsWith(DIST_DIR)) {
    return { status: 403, filePath: null };
  }

  try {
    const stat = await fsp.stat(fullPath);
    if (stat.isDirectory()) {
      const indexFile = path.join(fullPath, 'index.html');
      await fsp.access(indexFile);
      return { status: 200, filePath: indexFile, redirectTrailingSlash: !pathname.endsWith('/') };
    }
    if (stat.isFile()) {
      return { status: 200, filePath: fullPath };
    }
  } catch {
    // Tenta fallback para 404.html
  }

  const notFoundPath = path.join(DIST_DIR, '404.html');
  try {
    await fsp.access(notFoundPath);
    return { status: 404, filePath: notFoundPath };
  } catch {
    return { status: 404, filePath: null };
  }
}

/**
 * Inicia o servidor HTTP local.
 */
async function main() {
  await runBuild('inicial');
  await startWatchers();

  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
    const pathname = reqUrl.pathname;

    // Simula redirecionamentos de afiliados (/go/<slug>)
    if (redirectMap.has(pathname)) {
      const { to, status } = redirectMap.get(pathname);
      res.writeHead(status, { Location: to, 'Cache-Control': 'no-store' });
      res.end();
      return;
    }

    const resolved = await resolveDistFile(pathname);

    if (resolved.redirectTrailingSlash) {
      res.writeHead(301, { Location: `${pathname}/${reqUrl.search}` });
      res.end();
      return;
    }

    if (!resolved.filePath) {
      res.writeHead(resolved.status, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(resolved.status === 403 ? 'Acesso negado' : 'Página não encontrada');
      return;
    }

    const ext = path.extname(resolved.filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    try {
      const data = await fsp.readFile(resolved.filePath);
      res.writeHead(resolved.status, {
        'Content-Type': contentType,
        'Cache-Control': 'no-store',
      });
      res.end(data);
    } catch {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Erro interno ao ler arquivo estático.');
    }
  });

  server.listen(PORT, () => {
    console.log(`\n🚀 Servidor local ativo em http://localhost:${PORT}/`);
    console.log(`   • Painel CMS local: http://localhost:${PORT}/admin/`);
    console.log('   • Pressione Ctrl+C para encerrar.\n');
  });
}

main();