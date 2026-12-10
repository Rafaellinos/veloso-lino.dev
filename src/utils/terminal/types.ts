import type { Tone } from '../../config/profile';
import type { Locale } from '../../config/site';
import type { Dictionary } from '../../i18n/ui';

export type Theme = 'dark' | 'light';

/** Trecho de uma linha de saída. Sempre renderizado como texto, nunca como HTML. */
export interface Segment {
  text: string;
  tone?: Tone | 'muted' | 'error';
  bold?: boolean;
  /** Link externo ou âncora. */
  href?: string;
  /** Comando executado ao clicar. */
  command?: string;
  /** Arte ASCII: escondida de leitores de tela. */
  decorative?: boolean;
}

export type Line = Segment[];

export type TerminalAction = { type: 'clear' } | { type: 'exit' } | { type: 'theme'; theme: Theme };

export interface CommandResult {
  lines: Line[];
  action?: TerminalAction;
}

/** Textos longos vindos de src/content, já convertidos para texto simples. */
export interface TerminalContent {
  about: string[];
  neurodiversity: string[];
  now: {
    updated?: string;
    studying: string[];
    reading: string[];
    playing: string[];
    projects: string[];
    interests: string[];
  };
}

export interface CommandContext {
  locale: Locale;
  t: Dictionary;
  content: TerminalContent;
  /** Comandos executados antes deste, do mais antigo ao mais recente. */
  history: readonly string[];
  now: Date;
  theme: Theme;
}

export interface ParsedCommand {
  /** Nome do comando, em minúsculas. */
  name: string;
  args: string[];
  raw: string;
}
