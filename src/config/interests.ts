import type { Tone } from './profile';
import type { Localized } from './site';

/**
 * Árvore de `tree ~/interests`. Para expandir, adicione itens em `children`
 * ou novas categorias. `note` é um comentário opcional exibido após `#`.
 * Cada folha vira um diretório com `<nome>.md`, cujo texto fica em
 * src/content/interests/<categoria>/<nome>.md (ver src/utils/terminal/fs.ts).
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
