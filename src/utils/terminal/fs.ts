import { interests, type InterestNode } from '../../config/interests';
import type { Tone } from '../../config/profile';
import { projects, type Project } from '../../config/projects';
import type { Localized } from '../../config/site';
import { site } from '../../config/site';

/**
 * Sistema de arquivos virtual do terminal, montado a partir de src/config.
 * Só dados: nada aqui toca o disco ou o DOM.
 */
export type FsNode = DirNode | FileNode | LinkNode;

export interface DirNode {
  kind: 'dir';
  name: string;
  tone?: Tone;
  note?: Localized;
  children: FsNode[];
}

export interface FileNode {
  kind: 'file';
  name: string;
  /** Chave do conteúdo: `about.md`, `.bashrc` ou o id de um interesse (`geek/manga`). */
  source: string;
}

/** Projeto externo: aparece como diretório ou link simbólico, mas leva para outro site. */
export interface LinkNode {
  kind: 'link';
  name: string;
  project: Project;
}

/** Caminho relativo à home, em segmentos: `[]` é `~`. */
export type Path = readonly string[];

function interestDir(node: InterestNode, category: string): DirNode {
  const children = node.children ?? [];
  return {
    kind: 'dir',
    name: node.name,
    ...(node.tone ? { tone: node.tone } : {}),
    ...(node.note ? { note: node.note } : {}),
    children:
      children.length > 0
        ? children.map((child) => interestDir(child, node.name))
        : [
            {
              kind: 'file',
              name: `${node.name}.md`,
              source: category ? `${category}/${node.name}` : node.name,
            },
          ],
  };
}

export const interestsDir: DirNode = {
  kind: 'dir',
  name: 'interests',
  children: interests.map((node) => interestDir(node, '')),
};

export const home: DirNode = {
  kind: 'dir',
  name: '~',
  children: [
    {
      kind: 'dir',
      name: 'projects',
      children: projects.map((project): LinkNode => ({
        kind: 'link',
        name: project.name,
        project,
      })),
    },
    interestsDir,
    { kind: 'file', name: 'about.md', source: 'about.md' },
    { kind: 'file', name: 'neurodiversity.md', source: 'neurodiversity.md' },
    { kind: 'file', name: 'now.md', source: 'now.md' },
    { kind: 'file', name: '.bashrc', source: '.bashrc' },
  ],
};

/** Ids dos arquivos de interesse que precisam existir em src/content/interests. */
export function interestSources(dir: DirNode = interestsDir): string[] {
  return dir.children.flatMap((node) =>
    node.kind === 'dir' ? interestSources(node) : node.kind === 'file' ? [node.source] : [],
  );
}

export const isHidden = (node: FsNode): boolean => node.name.startsWith('.');

/**
 * Resolve um caminho digitado a partir do diretório atual.
 * Retorna `'outside'` para tudo que fica fora da home: lá não há permissão.
 */
export function resolvePath(cwd: Path, input: string): string[] | 'outside' {
  let base: string[] = [...cwd];
  let rest = input;
  if (input === '~' || input.startsWith('~/')) {
    base = [];
    rest = input.slice(1);
  } else if (input.startsWith('/')) {
    if (input !== site.home && !input.startsWith(`${site.home}/`)) return 'outside';
    base = [];
    rest = input.slice(site.home.length);
  }
  for (const segment of rest.split('/')) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') {
      if (base.length === 0) return 'outside';
      base.pop();
    } else {
      base.push(segment);
    }
  }
  return base;
}

/** Encontra o nó de um caminho já resolvido. */
export function lookup(path: Path, root: DirNode = home): FsNode | undefined {
  let node: FsNode = root;
  for (const segment of path) {
    if (node.kind !== 'dir') return undefined;
    const next: FsNode | undefined = node.children.find((child) => child.name === segment);
    if (!next) return undefined;
    node = next;
  }
  return node;
}

/** `~`, `~/interests/geek`... */
export const displayPath = (path: Path): string => ['~', ...path].join('/');

/** Caminho absoluto, para `pwd`. */
export const absolutePath = (path: Path): string => [site.home, ...path].join('/');

export interface TreeLine {
  /** Prefixo com `├──`, `└──` e `│`. */
  prefix: string;
  node: FsNode;
  path: string[];
}

/** Achata a árvore no formato do comando `tree`. Arquivos ocultos ficam de fora, como no `tree`. */
export function treeLines(dir: DirNode, path: Path, parentPrefix = ''): TreeLine[] {
  const visible = dir.children.filter((node) => !isHidden(node));
  return visible.flatMap((node, index) => {
    const last = index === visible.length - 1;
    const childPath = [...path, node.name];
    const line: TreeLine = {
      prefix: parentPrefix + (last ? '└── ' : '├── '),
      node,
      path: childPath,
    };
    return node.kind === 'dir'
      ? [line, ...treeLines(node, childPath, parentPrefix + (last ? '    ' : '│   '))]
      : [line];
  });
}

/** Conta diretórios e arquivos visíveis, como o resumo final do `tree`. */
export function countTree(dir: DirNode): { dirs: number; files: number } {
  return dir.children
    .filter((node) => !isHidden(node))
    .reduce(
      (acc, node) => {
        if (node.kind !== 'dir') return { ...acc, files: acc.files + 1 };
        const sub = countTree(node);
        return { dirs: acc.dirs + 1 + sub.dirs, files: acc.files + sub.files };
      },
      { dirs: 0, files: 0 },
    );
}
