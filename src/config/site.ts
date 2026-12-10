/**
 * Configuração geral do site. Dados pessoais ficam em profile.ts,
 * projetos em projects.ts e interesses em interests.ts.
 */
export const locales = ['pt-BR', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'pt-BR';

/** Texto que pode variar por idioma. */
export type Localized<T = string> = Record<Locale, T>;

export const site = {
  url: 'https://veloso-lino.dev',
  /** Usuário e host do prompt: `rafael@veloso-lino:~$`. */
  user: 'rafael',
  host: 'veloso-lino',
  /** Diretório "virtual" mostrado por `pwd` no terminal interativo. */
  home: '/home/rafael',
  author: 'Rafael Veloso Lino',
  /** Cor da barra do navegador, por tema. */
  themeColor: { dark: '#0D1117', light: '#FFFFFF' },
  ogImage: '/og.png',
} as const;

export const prompt = `${site.user}@${site.host}:~$`;
