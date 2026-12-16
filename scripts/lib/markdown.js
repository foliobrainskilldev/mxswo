/**
 * Conversor de Markdown para HTML usando `marked`.
 * Gera automaticamente IDs únicos em H2 e H3 e extrai o sumário (TOC).
 */

import { Marked } from 'marked';

/**
 * Remove tags HTML simples para extrair texto puro de um título.
 * @param {string} html
 * @returns {string}
 */
function stripHtml(html) {
  return String(html || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

/**
 * Converte texto em espanhol/português para um slug ASCII válido como atributo id.
 * @param {string} text
 * @returns {string}
 */
export function slugifyHeading(text) {
  const base = String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

  return base || 'seccion';
}

/**
 * Escapa caracteres especiais para uso seguro em atributos HTML.
 * @param {string} value
 * @returns {string}
 */
function escapeAttr(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Renderiza Markdown para HTML e devolve `{ html, toc }`.
 * @param {string} markdown
 * @returns {{ html: string, toc: Array<{ level: number, id: string, text: string }> }}
 */
export function renderMarkdown(markdown) {
  const toc = [];
  const usedIds = new Map();

  const markedInstance = new Marked({
    gfm: true,
    breaks: false,
  });

  const renderer = {
    heading({ tokens, depth }) {
      const renderedText = this.parser.parseInline(tokens);
      const plainText = stripHtml(renderedText);

      if (depth === 2 || depth === 3) {
        const rawSlug = slugifyHeading(plainText);
        const count = usedIds.get(rawSlug) || 0;
        usedIds.set(rawSlug, count + 1);
        const id = count === 0 ? rawSlug : `${rawSlug}-${count + 1}`;

        toc.push({
          level: depth,
          id,
          text: plainText,
        });

        return `<h${depth} id="${escapeAttr(id)}">${renderedText}</h${depth}>\n`;
      }

      return `<h${depth}>${renderedText}</h${depth}>\n`;
    },

    link({ href, title, tokens }) {
      const text = this.parser.parseInline(tokens);
      const safeHref = escapeAttr(href || '#');
      const titleAttr = title ? ` title="${escapeAttr(title)}"` : '';
      const isExternal = /^https?:\/\//i.test(href || '');
      const isAffiliateGo = /^\/go\//i.test(href || '');

      if (isAffiliateGo) {
        return `<a href="${safeHref}"${titleAttr} target="_blank" rel="sponsored nofollow noopener">${text}</a>`;
      }

      if (isExternal) {
        return `<a href="${safeHref}"${titleAttr} target="_blank" rel="noopener noreferrer">${text}</a>`;
      }

      return `<a href="${safeHref}"${titleAttr}>${text}</a>`;
    },

    image({ href, title, text }) {
      const safeHref = escapeAttr(href || '');
      const safeAlt = escapeAttr(text || '');
      const titleAttr = title ? ` title="${escapeAttr(title)}"` : '';
      return `<img src="${safeHref}" alt="${safeAlt}"${titleAttr} loading="lazy" decoding="async" />`;
    },

    table(token) {
      const headerCells = token.header
        .map((cell, idx) => {
          const align = token.align[idx] ? ` style="text-align:${token.align[idx]}"` : '';
          return `<th${align}>${this.parser.parseInline(cell.tokens)}</th>`;
        })
        .join('');

      const bodyRows = token.rows
        .map((row) => {
          const cells = row
            .map((cell, idx) => {
              const align = token.align[idx] ? ` style="text-align:${token.align[idx]}"` : '';
              return `<td${align}>${this.parser.parseInline(cell.tokens)}</td>`;
            })
            .join('');
          return `<tr>${cells}</tr>`;
        })
        .join('');

      return (
        `<div class="prose-table-wrap">` +
        `<table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>` +
        `</div>\n`
      );
    },
  };

  markedInstance.use({ renderer });

  const html = markedInstance.parse(String(markdown || ''));

  return { html, toc };
}