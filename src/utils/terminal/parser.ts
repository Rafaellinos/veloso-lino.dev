import type { ParsedCommand } from './types';

/** Limite de tamanho da entrada, para manter a simulação leve. */
export const MAX_INPUT_LENGTH = 256;

/**
 * Divide a entrada em palavras, respeitando aspas simples e duplas.
 * Não interpreta variáveis, pipes, redirecionamentos nem nada executável:
 * o resultado é só uma lista de strings.
 */
export function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let hasToken = false;

  for (const char of input.slice(0, MAX_INPUT_LENGTH)) {
    if (quote) {
      if (char === quote) quote = null;
      else current += char;
    } else if (char === '"' || char === "'") {
      quote = char;
      hasToken = true;
    } else if (/\s/.test(char)) {
      if (hasToken) tokens.push(current);
      current = '';
      hasToken = false;
    } else {
      current += char;
      hasToken = true;
    }
  }
  if (hasToken) tokens.push(current);
  return tokens;
}

/** Retorna `null` para entrada vazia ou só com espaços. */
export function parse(input: string): ParsedCommand | null {
  const [first, ...args] = tokenize(input);
  if (first === undefined || first === '') return null;
  return { name: first.toLowerCase(), args, raw: input.trim().slice(0, MAX_INPUT_LENGTH) };
}
