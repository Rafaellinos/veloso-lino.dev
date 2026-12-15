import { promptFor, type Locale } from '../../config/site';
import { useTranslations } from '../../i18n/ui';
import { execute, rich } from '../../utils/terminal/commands';
import { complete } from '../../utils/terminal/completion';
import { displayPath } from '../../utils/terminal/fs';
import { CommandHistory } from '../../utils/terminal/history';
import { parse } from '../../utils/terminal/parser';
import type { Line, Segment, TerminalContent } from '../../utils/terminal/types';
import { getTheme, setTheme } from '../../utils/theme';

/** Atributos que ligam o markup de InteractiveTerminal.astro a este controlador. */
export const SELECTORS = {
  window: '[data-terminal-window]',
  output: '[data-terminal-output]',
  form: '[data-terminal-form]',
  input: '[data-terminal-input]',
  prompt: '[data-terminal-prompt]',
  reopen: '[data-terminal-reopen]',
  run: '[data-run]',
} as const;

export interface TerminalOptions {
  locale: Locale;
  content: TerminalContent;
  now?: () => Date;
}

export interface TerminalHandle {
  run: (input: string) => void;
  history: CommandHistory;
}

function query<T extends Element>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Terminal: elemento ausente ${selector}`);
  return element;
}

/** Cria o DOM de um segmento. Sempre via textContent: nada vira HTML. */
function renderSegment(doc: Document, segment: Segment): HTMLElement {
  let element: HTMLElement;
  if (segment.href) {
    const link = doc.createElement('a');
    link.href = segment.href;
    if (/^https?:/.test(segment.href)) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    element = link;
  } else if (segment.command) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'term-cmd';
    button.dataset.run = segment.command;
    element = button;
  } else {
    element = doc.createElement('span');
  }
  element.textContent = segment.text;
  if (segment.tone) element.classList.add(`tone-${segment.tone}`);
  if (segment.bold) element.classList.add('font-bold');
  if (segment.decorative) element.setAttribute('aria-hidden', 'true');
  return element;
}

function renderLine(doc: Document, line: Line): HTMLElement {
  const element = doc.createElement('div');
  element.className = 'term-line';
  if (line.length > 0 && line.every((s) => s.decorative))
    element.setAttribute('aria-hidden', 'true');
  element.append(...line.map((segment) => renderSegment(doc, segment)));
  return element;
}

const prefersFinePointer = (win: Window): boolean =>
  win.matchMedia?.('(pointer: fine)').matches ?? true;

export function mountTerminal(root: HTMLElement, options: TerminalOptions): TerminalHandle {
  const doc = root.ownerDocument;
  const win = doc.defaultView ?? window;
  const t = useTranslations(options.locale);
  const history = new CommandHistory();
  const now = options.now ?? (() => new Date());

  const terminalWindow = query<HTMLElement>(root, SELECTORS.window);
  const output = query<HTMLElement>(root, SELECTORS.output);
  const form = query<HTMLFormElement>(root, SELECTORS.form);
  const input = query<HTMLInputElement>(root, SELECTORS.input);
  const reopen = query<HTMLButtonElement>(root, SELECTORS.reopen);
  const promptLabel = query<HTMLElement>(root, SELECTORS.prompt);
  /** Diretório atual, relativo à home. */
  let cwd: string[] = [];

  const print = (...lines: Line[]) => {
    output.append(...lines.map((line) => renderLine(doc, line)));
    output.scrollTop = output.scrollHeight;
  };
  const echo = (raw: string) =>
    print([{ text: promptFor(displayPath(cwd)), tone: 'green', bold: true }, { text: ` ${raw}` }]);

  const minimize = () => {
    terminalWindow.hidden = true;
    reopen.hidden = false;
    reopen.focus();
  };

  const restore = () => {
    terminalWindow.hidden = false;
    reopen.hidden = true;
    input.focus();
  };

  const run = (raw: string) => {
    if (terminalWindow.hidden) restore();
    const parsed = parse(raw);
    if (!parsed) {
      echo('');
      return;
    }
    history.push(parsed.raw);
    const result = execute(parsed, {
      locale: options.locale,
      t,
      content: options.content,
      history: history.entries,
      now: now(),
      theme: getTheme(doc),
      cwd,
    });

    if (result.action?.type === 'clear') {
      output.replaceChildren();
      return;
    }
    echo(parsed.raw);
    print(...result.lines);
    if (result.action?.type === 'theme') setTheme(result.action.theme, doc);
    if (result.action?.type === 'exit') minimize();
    if (result.action?.type === 'cd') {
      cwd = result.action.cwd;
      promptLabel.textContent = promptFor(displayPath(cwd));
    }
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = input.value;
    input.value = '';
    run(value);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      input.value = history.previous(input.value);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      input.value = history.next();
    } else if (event.key === 'Tab' && !event.shiftKey && input.value.trim() !== '') {
      // Com o campo vazio, Tab segue o fluxo normal de foco: o terminal nunca prende o teclado.
      event.preventDefault();
      const { value, options: choices } = complete(input.value, cwd);
      if (choices.length > 0) {
        echo(input.value);
        print(choices.map((choice): Segment => ({ text: `${choice}  `, tone: 'green' })));
      }
      input.value = value;
    } else if (event.ctrlKey && event.key.toLowerCase() === 'l') {
      event.preventDefault();
      output.replaceChildren();
    } else if (
      event.ctrlKey &&
      event.key.toLowerCase() === 'c' &&
      input.selectionStart === input.selectionEnd
    ) {
      // Ctrl+C sem texto selecionado cancela a linha, como num shell; com seleção, copia.
      event.preventDefault();
      echo(`${input.value}^C`);
      input.value = '';
      history.reset();
    }
  });

  root.addEventListener('click', (event) => {
    const target = event.target as Element | null;
    const trigger = target?.closest<HTMLElement>(SELECTORS.run);
    if (trigger?.dataset.run) {
      run(trigger.dataset.run);
      if (prefersFinePointer(win)) input.focus();
      return;
    }
    // Clicar na área de saída foca o campo, a menos que haja texto selecionado ou um link.
    if (
      target &&
      output.contains(target) &&
      !target.closest('a') &&
      prefersFinePointer(win) &&
      !win.getSelection?.()?.toString()
    ) {
      input.focus();
    }
  });

  reopen.addEventListener('click', restore);

  print(rich(t.terminal.welcome, 'muted'));
  return { run, history };
}
