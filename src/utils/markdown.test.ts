import { describe, expect, it } from 'vitest';
import { markdownToParagraphs } from './markdown';

describe('markdownToParagraphs', () => {
  it('separa parágrafos e remove marcação', () => {
    const markdown =
      '# Título\n\nUm **texto** com `código` e\num [link](https://x.dev).\n\n\n_Fim_.';
    expect(markdownToParagraphs(markdown)).toEqual([
      'Título',
      'Um texto com código e um link.',
      'Fim.',
    ]);
  });

  it('ignora conteúdo vazio', () => {
    expect(markdownToParagraphs('\n\n  \n')).toEqual([]);
  });
});
