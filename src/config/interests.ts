import type { Tone } from './profile';
import type { Localized } from './site';

/**
 * Árvore de `tree ~/interests`. Para expandir, adicione itens em `children`
 * ou novas categorias. `note` é um comentário opcional exibido após `#`.
 */
export interface InterestNode {
  name: string;
  /** Cor da categoria (apenas no primeiro nível). */
  tone?: Tone;
  note?: Localized;
  children?: InterestNode[];
}

export const interests: InterestNode[] = [
  {
    name: 'technology',
    tone: 'blue',
    children: [
      { name: 'software-engineering' },
      { name: 'linux' },
      { name: 'cloud-computing' },
      { name: 'artificial-intelligence' },
    ],
  },
  {
    name: 'economics',
    tone: 'yellow',
    children: [{ name: 'finance' }, { name: 'economics' }],
  },
  {
    name: 'geek',
    tone: 'purple',
    children: [
      {
        name: 'manga',
        note: { 'pt-BR': 'lê-se da direita para a esquerda', en: 'read right to left' },
      },
      { name: 'anime' },
      { name: 'pokemon' },
      { name: 'gaming', note: { 'pt-BR': 'press start', en: 'press start' } },
    ],
  },
  {
    name: 'music',
    tone: 'green',
    children: [{ name: 'rock' }],
  },
];

export interface TreeLine {
  /** Prefixo com `├──`, `└──` e `│`. */
  prefix: string;
  name: string;
  isDir: boolean;
  tone?: Tone;
  note?: Localized;
}

/** Achata a árvore em linhas no formato do comando `tree`. */
export function toTreeLines(nodes: InterestNode[], parentPrefix = ''): TreeLine[] {
  return nodes.flatMap((node, index) => {
    const last = index === nodes.length - 1;
    const children = node.children ?? [];
    const line: TreeLine = {
      prefix: parentPrefix + (last ? '└── ' : '├── '),
      name: node.name,
      isDir: children.length > 0,
      ...(node.tone ? { tone: node.tone } : {}),
      ...(node.note ? { note: node.note } : {}),
    };
    return [line, ...toTreeLines(children, parentPrefix + (last ? '    ' : '│   '))];
  });
}

/** Conta diretórios e arquivos, como o resumo final do `tree`. */
export function countTree(nodes: InterestNode[]): { dirs: number; files: number } {
  return nodes.reduce(
    (acc, node) => {
      const sub = countTree(node.children ?? []);
      const isDir = (node.children ?? []).length > 0;
      return {
        dirs: acc.dirs + sub.dirs + (isDir ? 1 : 0),
        files: acc.files + sub.files + (isDir ? 0 : 1),
      };
    },
    { dirs: 0, files: 0 },
  );
}
