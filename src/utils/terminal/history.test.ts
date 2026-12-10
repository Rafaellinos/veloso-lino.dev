import { describe, expect, it } from 'vitest';
import { CommandHistory } from './history';

describe('CommandHistory', () => {
  it('navega para trás e para frente, restaurando o rascunho', () => {
    const history = new CommandHistory();
    history.push('help');
    history.push('ls');

    expect(history.previous('rasc')).toBe('ls');
    expect(history.previous('ls')).toBe('help');
    expect(history.previous('help')).toBe('help');
    expect(history.next()).toBe('ls');
    expect(history.next()).toBe('rasc');
    expect(history.next()).toBe('rasc');
  });

  it('ignora entradas vazias e repetições seguidas', () => {
    const history = new CommandHistory();
    history.push('help');
    history.push('help');
    history.push('   ');
    history.push('ls');
    history.push('help');
    expect(history.entries).toEqual(['help', 'ls', 'help']);
  });

  it('sem histórico, mantém o texto atual', () => {
    expect(new CommandHistory().previous('abc')).toBe('abc');
  });

  it('respeita o limite de entradas', () => {
    const history = new CommandHistory(2);
    ['a', 'b', 'c'].forEach((c) => history.push(c));
    expect(history.entries).toEqual(['b', 'c']);
  });
});
