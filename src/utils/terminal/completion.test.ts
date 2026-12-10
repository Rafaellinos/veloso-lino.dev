import { describe, expect, it } from 'vitest';
import { complete } from './completion';

describe('complete', () => {
  it('completa um comando único com espaço no final', () => {
    expect(complete('fast')).toEqual({ value: 'fastfetch ', options: [] });
  });

  it('lista opções quando há mais de uma', () => {
    expect(complete('h')).toEqual({ value: 'h', options: ['help', 'history'] });
  });

  it('avança até o prefixo comum', () => {
    expect(complete('n')).toEqual({ value: 'n', options: ['neurodiversity', 'now'] });
    expect(complete('neu')).toEqual({ value: 'neurodiversity ', options: [] });
  });

  it('não completa nada desconhecido', () => {
    expect(complete('xyz')).toEqual({ value: 'xyz', options: [] });
  });

  it('não sugere easter eggs escondidos', () => {
    expect(complete('sud').value).toBe('sud');
    expect(complete('vi').value).toBe('vi');
  });

  it('completa argumentos de comandos', () => {
    expect(complete('theme l')).toEqual({ value: 'theme light ', options: [] });
    expect(complete('cat ab')).toEqual({ value: 'cat about.md ', options: [] });
    expect(complete('ls pro')).toEqual({ value: 'ls projects/', options: [] });
  });

  it('aceita maiúsculas no nome do comando', () => {
    expect(complete('FAST').value).toBe('fastfetch ');
    expect(complete('THEME d').value).toBe('THEME dark ');
  });
});
