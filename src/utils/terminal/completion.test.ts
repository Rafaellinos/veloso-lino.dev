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
    expect(complete('ls -l')).toEqual({ value: 'ls -la ', options: [] });
  });

  it('completa caminhos relativos ao diretório atual', () => {
    expect(complete('cd interests/ge')).toEqual({ value: 'cd interests/geek/', options: [] });
    expect(complete('cat ~/interests/geek/manga/m').value).toBe(
      'cat ~/interests/geek/manga/manga.md ',
    );
    expect(complete('cat m', ['interests', 'geek', 'manga']).value).toBe('cat manga.md ');
    expect(complete('cd ../m', ['interests', 'geek']).value).toBe('cd ../music/');
  });

  it('cd só sugere diretórios e ocultos só com ponto', () => {
    expect(complete('cd a').value).toBe('cd a');
    expect(complete('cat .b').value).toBe('cat .bashrc ');
    expect(complete('cat ').options).not.toContain('.bashrc');
  });

  it('aceita maiúsculas no nome do comando', () => {
    expect(complete('FAST').value).toBe('fastfetch ');
    expect(complete('THEME d').value).toBe('THEME dark ');
  });
});
