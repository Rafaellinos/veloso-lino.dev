import { argumentsFor, publicCommands } from './commands';

export interface Completion {
  /** Novo valor do campo. Igual à entrada quando não há o que completar. */
  value: string;
  /** Opções a listar quando há mais de uma possibilidade. */
  options: string[];
}

function commonPrefix(words: string[]): string {
  return words.reduce((prefix, word) => {
    let i = 0;
    while (i < prefix.length && prefix[i] === word[i]) i++;
    return prefix.slice(0, i);
  });
}

function completeWord(
  partial: string,
  candidates: readonly string[],
): { word: string; options: string[] } {
  const matches = candidates.filter((c) => c.startsWith(partial));
  if (matches.length === 0) return { word: partial, options: [] };
  if (matches.length === 1) {
    const [match = partial] = matches;
    return { word: match.endsWith('/') ? match : `${match} `, options: [] };
  }
  const prefix = commonPrefix(matches);
  return prefix.length > partial.length
    ? { word: prefix, options: [] }
    : { word: partial, options: matches };
}

/** Completa o nome do comando ou o argumento sendo digitado (Tab). */
export function complete(input: string): Completion {
  const value = input.replace(/^\s+/, '');
  const firstSpace = value.search(/\s/);

  if (firstSpace === -1) {
    const { word, options } = completeWord(value.toLowerCase(), publicCommands());
    return { value: options.length ? input : word, options };
  }

  const name = value.slice(0, firstSpace).toLowerCase();
  const lastSpace = value.search(/\s\S*$/);
  const base = value.slice(0, lastSpace + 1);
  const partial = value.slice(lastSpace + 1);
  const { word, options } = completeWord(partial, argumentsFor(name));
  return { value: options.length ? input : base + word, options };
}
