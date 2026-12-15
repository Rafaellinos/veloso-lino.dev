import { argumentsFor, pathsFor, publicCommands } from './commands';
import { isHidden, lookup, resolvePath, type Path } from './fs';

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

/** Caminhos que começam com `partial`, relativos ao diretório atual. */
function pathCandidates(kind: 'all' | 'dirs', partial: string, cwd: Path): string[] {
  const dirPart = partial.slice(0, partial.lastIndexOf('/') + 1);
  const namePart = partial.slice(dirPart.length);
  const path = resolvePath(cwd, dirPart || '.');
  const dir = path === 'outside' ? undefined : lookup(path);
  if (dir?.kind !== 'dir') return [];
  return dir.children
    .filter((child) => namePart.startsWith('.') || !isHidden(child))
    .filter((child) => kind === 'all' || child.kind === 'dir')
    .map((child) => dirPart + child.name + (child.kind === 'dir' ? '/' : ''));
}

/** Completa o nome do comando ou o argumento sendo digitado (Tab). */
export function complete(input: string, cwd: Path = []): Completion {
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
  const kind = pathsFor(name);
  const candidates = [
    ...argumentsFor(name),
    ...(kind && !partial.startsWith('-') ? pathCandidates(kind, partial, cwd) : []),
  ];
  const { word, options } = completeWord(partial, candidates);
  return { value: options.length ? input : base + word, options };
}
