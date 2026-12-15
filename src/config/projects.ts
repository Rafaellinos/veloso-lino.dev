import type { Tone } from './profile';
import type { Localized } from './site';

/**
 * Sites do "universo digital", exibidos como `ls -la ~/projects`.
 * `icon` é o nome de um ícone Lucide mapeado em ProjectList.astro.
 */
export interface Project {
  /** Nome do diretório (sem a barra final). */
  name: string;
  url: string;
  /** Rótulo curto da URL, sem protocolo. */
  host: string;
  /** Exibido como link simbólico (`->`), como em `ls -la`. */
  symlink?: boolean;
  tone: Tone;
  icon: 'blog' | 'heart' | 'wallet' | 'briefcase' | 'tv';
  title: Localized;
  description: Localized;
}

export const projects: Project[] = [
  {
    name: 'blog',
    url: 'https://blog.veloso-lino.dev/',
    host: 'blog.veloso-lino.dev',
    tone: 'green',
    icon: 'blog',
    title: { 'pt-BR': 'Blog pessoal', en: 'Personal blog' },
    description: {
      'pt-BR': 'Tecnologia, ideias e reflexões.',
      en: 'Technology, ideas and reflections.',
    },
  },
  {
    name: 'yasmin',
    url: 'https://yasmin.veloso-lino.dev/',
    host: 'yasmin.veloso-lino.dev',
    tone: 'purple',
    icon: 'heart',
    title: { 'pt-BR': 'Meu site de casamento', en: 'Our wedding site' },
    description: {
      'pt-BR': 'Nossa história e memórias.',
      en: 'Our story and memories.',
    },
  },
  {
    name: 'plutus',
    url: 'https://plutus.veloso-lino.dev/',
    host: 'plutus.veloso-lino.dev',
    tone: 'yellow',
    icon: 'wallet',
    title: { 'pt-BR': 'Plutus', en: 'Plutus' },
    description: {
      'pt-BR': 'Projeto pessoal de organização e controle financeiro.',
      en: 'Personal project for organizing and tracking finances.',
    },
  },
  {
    name: 'linkedin',
    url: 'https://www.linkedin.com/in/rafaellinosouza/',
    host: 'linkedin.com/in/rafaellinosouza',
    symlink: true,
    tone: 'blue',
    icon: 'briefcase',
    title: { 'pt-BR': 'LinkedIn', en: 'LinkedIn' },
    description: {
      'pt-BR': 'Minha trajetória profissional.',
      en: 'My professional path.',
    },
  },
  {
    name: 'myanimelist',
    url: 'https://myanimelist.net/profile/nerociffer',
    host: 'myanimelist.net/profile/nerociffer',
    symlink: true,
    tone: 'purple',
    icon: 'tv',
    title: { 'pt-BR': 'MyAnimeList', en: 'MyAnimeList' },
    description: {
      'pt-BR': 'Minha lista de animes e mangás.',
      en: 'My anime and manga list.',
    },
  },
];
