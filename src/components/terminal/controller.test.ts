// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TerminalContent } from '../../utils/terminal/types';
import { mountTerminal, type TerminalHandle } from './controller';

/** Mesmo esqueleto de InteractiveTerminal.astro (atributos data-terminal-*). */
const MARKUP = `
  <div data-terminal>
    <div data-terminal-window>
      <div data-terminal-output role="log"></div>
      <form data-terminal-form>
        <label><span data-terminal-prompt>rafael@veloso-lino:~$</span></label>
        <input data-terminal-input />
      </form>
    </div>
    <button data-terminal-reopen hidden>reabrir</button>
    <button data-run="help" id="quick-help">help</button>
  </div>`;

const content: TerminalContent = {
  about: ['Sobre.'],
  neurodiversity: ['Neuro.'],
  now: { studying: [], reading: [], playing: [], projects: [] },
  interests: {},
};

let terminal: TerminalHandle;
let root: HTMLElement;
let input: HTMLInputElement;
let output: HTMLElement;

/** querySelector que falha o teste se o elemento não existir. */
function $<T extends Element>(selector: string, scope: ParentNode = document): T {
  const element = scope.querySelector<T>(selector);
  if (!element) throw new Error(`Elemento ausente: ${selector}`);
  return element;
}

const outputText = () => output.textContent ?? '';

function type(value: string) {
  input.value = value;
  input.closest('form')?.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
}

function press(key: string, init: KeyboardEventInit = {}) {
  const event = new KeyboardEvent('keydown', { key, cancelable: true, bubbles: true, ...init });
  input.dispatchEvent(event);
  return event;
}

beforeEach(() => {
  document.documentElement.dataset.theme = 'dark';
  document.body.innerHTML = MARKUP;
  root = $<HTMLElement>('[data-terminal]', document);
  input = $<HTMLInputElement>('[data-terminal-input]', root);
  output = $<HTMLElement>('[data-terminal-output]', root);
  window.matchMedia = vi
    .fn()
    .mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
  terminal = mountTerminal(root, {
    locale: 'pt-BR',
    content,
    now: () => new Date('2026-12-10T12:00:00Z'),
  });
});

describe('terminal interativo', () => {
  it('mostra a mensagem de boas-vindas com o help clicável', () => {
    expect(outputText()).toContain('Digite help');
    expect(output.querySelector('[data-run="help"]')).not.toBeNull();
  });

  it('executa um comando ao enviar o formulário e limpa o campo', () => {
    type('pwd');
    expect(outputText()).toContain('rafael@veloso-lino:~$ pwd');
    expect(outputText()).toContain('/home/rafael');
    expect(input.value).toBe('');
  });

  it('navega no histórico com as setas', () => {
    type('help');
    type('pwd');
    expect(press('ArrowUp').defaultPrevented).toBe(true);
    expect(input.value).toBe('pwd');
    press('ArrowUp');
    expect(input.value).toBe('help');
    press('ArrowDown');
    expect(input.value).toBe('pwd');
    press('ArrowDown');
    expect(input.value).toBe('');
  });

  it('completa com Tab', () => {
    input.value = 'fastf';
    expect(press('Tab').defaultPrevented).toBe(true);
    expect(input.value).toBe('fastfetch ');
  });

  it('lista as opções do Tab quando há mais de uma', () => {
    input.value = 'h';
    press('Tab');
    expect(outputText()).toContain('help');
    expect(outputText()).toContain('history');
    expect(input.value).toBe('h');
  });

  it('não prende o foco: Tab com campo vazio e Shift+Tab seguem o fluxo normal', () => {
    expect(press('Tab').defaultPrevented).toBe(false);
    input.value = 'he';
    expect(press('Tab', { shiftKey: true }).defaultPrevented).toBe(false);
  });

  it('clear limpa a saída', () => {
    type('help');
    type('clear');
    expect(output.childElementCount).toBe(0);
  });

  it('Ctrl+L limpa e Ctrl+C cancela a linha', () => {
    type('help');
    press('l', { ctrlKey: true });
    expect(output.childElementCount).toBe(0);
    input.value = 'whoa';
    press('c', { ctrlKey: true });
    expect(outputText()).toContain('whoa^C');
    expect(input.value).toBe('');
  });

  it('exit minimiza e o botão reabre o terminal', () => {
    const windowEl = $<HTMLElement>('[data-terminal-window]', root);
    const reopen = $<HTMLButtonElement>('[data-terminal-reopen]', root);
    type('exit');
    expect(windowEl.hidden).toBe(true);
    expect(reopen.hidden).toBe(false);
    expect(document.activeElement).toBe(reopen);
    reopen.click();
    expect(windowEl.hidden).toBe(false);
    expect(document.activeElement).toBe(input);
  });

  it('theme altera o tema do documento e salva a preferência', () => {
    type('theme');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
    type('theme dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('comandos clicáveis (atalhos e saída) executam o comando', () => {
    $<HTMLButtonElement>('#quick-help', document).click();
    expect(outputText()).toContain('Comandos disponíveis');
    $<HTMLButtonElement>('[data-run="whoami"]', output).click();
    expect(outputText()).toContain('Rafael Veloso Lino — Desenvolvedor de software');
  });

  it('links de projetos abrem em nova aba com rel seguro', () => {
    type('projects');
    const link = $<HTMLAnchorElement>('a[href="https://blog.veloso-lino.dev/"]', output);
    expect(link.target).toBe('_blank');
    expect(link.rel).toBe('noopener noreferrer');
  });

  it('nunca interpreta a entrada como HTML', () => {
    type('echo <img src=x onerror="window.__pwned=1">');
    expect(output.querySelector('img')).toBeNull();
    expect(outputText()).toContain('<img src=x onerror=window.__pwned=1>');
  });

  it('arte ASCII do fastfetch fica escondida de leitores de tela', () => {
    type('fastfetch');
    const art = [...output.querySelectorAll('.term-line')].find((line) =>
      line.textContent?.includes('╭────╮'),
    );
    expect(art?.getAttribute('aria-hidden')).toBe('true');
  });

  it('guarda o histórico da sessão', () => {
    type('help');
    type('   ');
    type('pwd');
    expect(terminal.history.entries).toEqual(['help', 'pwd']);
  });

  it('cd atualiza o prompt, o pwd e a base do Tab', () => {
    const prompt = $<HTMLElement>('[data-terminal-prompt]', root);
    type('cd interests/geek');
    expect(prompt.textContent).toBe('rafael@veloso-lino:~/interests/geek$');
    type('pwd');
    expect(outputText()).toContain('rafael@veloso-lino:~/interests/geek$ pwd');
    expect(outputText()).toContain('/home/rafael/interests/geek');
    input.value = 'cd man';
    press('Tab');
    expect(input.value).toBe('cd manga/');
    type('cd');
    expect(prompt.textContent).toBe('rafael@veloso-lino:~$');
  });
});
