/**
 * Geração de hash determinístico para cache imutável de assets (/assets/*.css, /assets/*.js).
 */

import { createHash } from 'node:crypto';

/**
 * Calcula um hash SHA-256 curto para versionamento de arquivos estáticos.
 * @param {string | Buffer} content
 * @param {number} [length=8]
 * @returns {string}
 */
export function contentHash(content, length = 8) {
  return createHash('sha256').update(content).digest('hex').slice(0, length);
}