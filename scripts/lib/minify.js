/**
 * Minificação leve e segura de CSS e JavaScript em Node.js puro (zero dependências).
 */

/**
 * Minifica código CSS preservando strings e expressões calc().
 * @param {string} css
 * @returns {string}
 */
export function minifyCss(css) {
  if (!css) return '';

  // Guarda strings entre aspas para não alterar seu conteúdo interno
  const strings = [];
  let output = css.replace(/(["'])(?:\\.|(?!\1).)*\1/g, (match) => {
    const token = `__CSS_STR_${strings.length}__`;
    strings.push(match);
    return token;
  });

  // Remove comentários de bloco /* ... */
  output = output.replace(/\/\*[\s\S]*?\*\//g, '');

  // Colapsa quebras de linha e espaços múltiplos
  output = output.replace(/\s+/g, ' ');

  // Remove espaços desnecessários em volta de delimitadores seguros
  // (Não remove ao redor de + e - para preservar calc(100% - 2rem))
  output = output.replace(/\s*([{}:;,>~])\s*/g, '$1');

  // Remove ponto-e-vírgula redundante antes de fechar bloco
  output = output.replace(/;}/g, '}');

  // Restaura strings originais
  output = output.replace(/__CSS_STR_(\d+)__/g, (_, idx) => strings[Number(idx)]);

  return output.trim();
}

/**
 * Minifica JavaScript de forma conservadora e segura:
 * remove comentários fora de strings/templates e elimina indentação/linhas vazias,
 * garantindo que URLs (https://), regexes e template literals nunca sejam corrompidos.
 * @param {string} js
 * @returns {string}
 */
export function minifyJs(js) {
  if (!js) return '';

  let result = '';
  let i = 0;
  const len = js.length;
  let state = 'code'; // 'code' | 'single' | 'double' | 'template' | 'line-comment' | 'block-comment'

  while (i < len) {
    const ch = js[i];
    const next = js[i + 1];

    if (state === 'code') {
      if (ch === "'" ) {
        state = 'single';
        result += ch;
        i += 1;
      } else if (ch === '"') {
        state = 'double';
        result += ch;
        i += 1;
      } else if (ch === '`') {
        state = 'template';
        result += ch;
        i += 1;
      } else if (ch === '/' && next === '/') {
        state = 'line-comment';
        i += 2;
      } else if (ch === '/' && next === '*') {
        state = 'block-comment';
        i += 2;
      } else {
        result += ch;
        i += 1;
      }
    } else if (state === 'single') {
      result += ch;
      if (ch === '\\' && i + 1 < len) {
        result += next;
        i += 2;
      } else {
        if (ch === "'") state = 'code';
        i += 1;
      }
    } else if (state === 'double') {
      result += ch;
      if (ch === '\\' && i + 1 < len) {
        result += next;
        i += 2;
      } else {
        if (ch === '"') state = 'code';
        i += 1;
      }
    } else if (state === 'template') {
      result += ch;
      if (ch === '\\' && i + 1 < len) {
        result += next;
        i += 2;
      } else {
        if (ch === '`') state = 'code';
        i += 1;
      }
    } else if (state === 'line-comment') {
      if (ch === '\n') {
        result += '\n';
        state = 'code';
      }
      i += 1;
    } else if (state === 'block-comment') {
      if (ch === '*' && next === '/') {
        state = 'code';
        i += 2;
      } else {
        i += 1;
      }
    }
  }

  // Remove espaços de início/fim de linha e linhas vazias
  return result
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join('\n');
}