import { describe, expect, it } from 'vitest';
import { MAX_INPUT_LENGTH, parse, tokenize } from './parser';

describe('tokenize', () => {
  it('separa palavras ignorando espaços extras', () => {
    expect(tokenize('  ls   -la  ~/projects ')).toEqual(['ls', '-la', '~/projects']);
  });

  it('respeita aspas simples e duplas', () => {
    expect(tokenize(`echo "olá mundo" 'a b'`)).toEqual(['echo', 'olá mundo', 'a b']);
  });

  it('mantém argumentos vazios entre aspas', () => {
    expect(tokenize(`echo ""`)).toEqual(['echo', '']);
  });

  it('trata aspas sem fechamento como texto até o fim', () => {
    expect(tokenize('echo "aberto')).toEqual(['echo', 'aberto']);
  });

  it('não interpreta metacaracteres de shell', () => {
    expect(tokenize('echo $(whoami) | rm; `date`')).toEqual([
      'echo',
      '$(whoami)',
      '|',
      'rm;',
      '`date`',
    ]);
  });

  it('limita o tamanho da entrada', () => {
    const tokens = tokenize('x'.repeat(MAX_INPUT_LENGTH * 2));
    expect(tokens[0]).toHaveLength(MAX_INPUT_LENGTH);
  });
});

describe('parse', () => {
  it('retorna null para entrada vazia', () => {
    expect(parse('')).toBeNull();
    expect(parse('    ')).toBeNull();
  });

  it('normaliza o nome do comando para minúsculas', () => {
    expect(parse('HELP')).toEqual({ name: 'help', args: [], raw: 'HELP' });
  });

  it('separa nome e argumentos', () => {
    expect(parse(' theme light ')).toEqual({ name: 'theme', args: ['light'], raw: 'theme light' });
  });
});
