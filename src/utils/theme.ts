import { site } from '../config/site';
import type { Theme } from './terminal/types';

/** Chave no localStorage. O script inline em BaseLayout usa o mesmo valor. */
export const THEME_STORAGE_KEY = 'theme';
export const THEME_EVENT = 'themechange';

export function getTheme(doc: Document = document): Theme {
  return doc.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

/** Aplica o tema, salva a preferência e avisa os outros componentes. */
export function setTheme(theme: Theme, doc: Document = document): void {
  doc.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Armazenamento indisponível (modo privado, bloqueio): o tema vale só para esta página.
  }
  doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', site.themeColor[theme]);
  doc.dispatchEvent(new CustomEvent<Theme>(THEME_EVENT, { detail: theme }));
}

export function toggleTheme(doc: Document = document): Theme {
  const next = getTheme(doc) === 'dark' ? 'light' : 'dark';
  setTheme(next, doc);
  return next;
}
