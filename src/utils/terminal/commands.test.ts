import { describe, expect, it } from 'vitest';
import { projects } from '../../config/projects';
import { site, type Locale } from '../../config/site';
import { useTranslations } from '../../i18n/ui';
import { commands, execute, levenshtein, publicCommands, rich, suggest } from './commands';
import { parse } from './parser';
import type { CommandContext, CommandResult, TerminalContent } from './types';

const content: TerminalContent = {
  about: ['Primeiro parágrafo.', 'Segundo parágrafo.'],
  neurodiversity: ['Sou autista.'],
  now: { studying: [], reading: [], playing: [], projects: [], interests: [] },
};

function context(
  overrides: Partial<CommandContext> = {},
  locale: Locale = 'pt-BR',
): CommandContext {
  return {
    locale,
    t: useTranslations(locale),
    content,
    history: [],
    now: new Date('2026-12-10T12:00:00Z'),
    theme: 'dark',
    ...overrides,
  };
}

function run(input: string, ctx = context()): CommandResult {
  const parsed = parse(input);
  if (!parsed) throw new Error('entrada vazia');
  return execute(parsed, ctx);
}

const text = (result: CommandResult) =>
  result.lines.map((line) => line.map((s) => s.text).join('')).join('\n');

describe('registro de comandos', () => {
  it('expõe os comandos pedidos na especificação, nesta ordem', () => {
    expect(publicCommands()).toEqual([
      'help',
      'whoami',
      'fastfetch',
      'about',
      'neurodiversity',
      'ls',
      'projects',
      'interests',
      'now',
      'clear',
      'history',
      'pwd',
      'date',
      'theme',
      'exit',
    ]);
  });

  it('todo comando público tem descrição nos dois idiomas', () => {
    for (const locale of ['pt-BR', 'en'] as const) {
      const descriptions = useTranslations(locale).terminal.descriptions;
      for (const name of publicCommands()) {
        expect(descriptions[name as keyof typeof descriptions], `${locale}:${name}`).toBeTruthy();
      }
    }
  });

  it('nenhum comando produz saída vazia sem ação', () => {
    for (const name of commands.keys()) {
      const result = run(name);
      expect(result.lines.length > 0 || result.action !== undefined, name).toBe(true);
    }
  });
});

describe('comandos', () => {
  it('help lista comandos clicáveis e esconde easter eggs', () => {
    const result = run('help');
    const clickable = result.lines
      .flat()
      .filter((s) => s.command)
      .map((s) => s.command);
    expect(clickable).toEqual(publicCommands());
    expect(text(result)).not.toMatch(/sudo|vim|coffee/);
  });

  it('whoami mostra nome, ocupação e cidade', () => {
    expect(text(run('whoami'))).toContain(
      'Rafael Veloso Lino — Desenvolvedor de software em São Paulo.',
    );
    expect(text(run('whoami', context({}, 'en')))).toContain('Software developer in São Paulo.');
  });

  it('fastfetch mostra o perfil e marca a arte ASCII como decorativa', () => {
    const result = run('fastfetch');
    expect(text(result)).toContain('Autista ∞');
    expect(text(result)).toContain(`${site.user}@${site.host}`);
    const art = result.lines.filter((line) => line.some((s) => s.text.includes('╭────╮')));
    expect(art.length).toBeGreaterThan(0);
    expect(art.flat().every((s) => s.decorative)).toBe(true);
  });

  it('about e cat about.md mostram o mesmo texto', () => {
    expect(text(run('about'))).toBe('Primeiro parágrafo.\n\nSegundo parágrafo.');
    expect(text(run('cat about.md'))).toBe(text(run('about')));
    expect(text(run('cat ~/about.md'))).toBe(text(run('about')));
  });

  it('neurodiversity inclui o símbolo do infinito', () => {
    expect(text(run('neurodiversity'))).toMatch(/^∞ Neurodiversidade/);
  });

  it('ls lista diretórios e arquivos clicáveis', () => {
    const commandsInLs = run('ls')
      .lines.flat()
      .map((s) => s.command)
      .filter(Boolean);
    expect(commandsInLs).toEqual(expect.arrayContaining(['projects', 'interests', 'cat about.md']));
  });

  it('ls ~/projects equivale a projects', () => {
    expect(text(run('ls -la ~/projects'))).toBe(text(run('projects')));
    expect(text(run('ls interests/'))).toBe(text(run('interests')));
  });

  it('projects tem um link para cada projeto', () => {
    const links = run('projects')
      .lines.flat()
      .map((s) => s.href)
      .filter(Boolean);
    expect(links).toEqual(projects.map((p) => p.url));
  });

  it('interests desenha a árvore', () => {
    const output = text(run('interests'));
    expect(output).toContain('├── technology/');
    expect(output).toContain('│   └── artificial-intelligence');
    expect(output).toContain('└── music/');
    expect(output).toContain('    └── rock');
    expect(output).toContain('4 diretórios, 11 arquivos');
  });

  it('now sem informações avisa em vez de inventar', () => {
    expect(text(run('now'))).toContain('Ainda não escrevi nada aqui');
  });

  it('now lista apenas os campos preenchidos', () => {
    const ctx = context({
      content: { ...content, now: { ...content.now, reading: ['Um livro'], updated: '1 de jan.' } },
    });
    const output = text(run('now', ctx));
    expect(output).toContain('Lendo:');
    expect(output).toContain('• Um livro');
    expect(output).not.toContain('Estudando');
    expect(output).toContain('Atualizado em 1 de jan.');
  });

  it('clear e exit retornam ações', () => {
    expect(run('clear').action).toEqual({ type: 'clear' });
    expect(run('exit').action).toEqual({ type: 'exit' });
  });

  it('history numera os comandos da sessão', () => {
    expect(text(run('history', context({ history: ['help', 'ls'] })))).toBe('   1  help\n   2  ls');
    expect(text(run('history'))).toContain('Nenhum comando');
  });

  it('pwd mostra o diretório virtual', () => {
    expect(text(run('pwd'))).toBe('/home/rafael');
  });

  it('date usa o relógio do contexto e o idioma', () => {
    expect(text(run('date'))).toContain('2026');
    expect(text(run('date', context({}, 'en')))).toMatch(/December/);
  });

  it('theme alterna, define e valida o tema', () => {
    expect(run('theme').action).toEqual({ type: 'theme', theme: 'light' });
    expect(run('theme', context({ theme: 'light' })).action).toEqual({
      type: 'theme',
      theme: 'dark',
    });
    expect(run('theme dark').action).toEqual({ type: 'theme', theme: 'dark' });
    const invalid = run('theme rosa');
    expect(invalid.action).toBeUndefined();
    expect(text(invalid)).toContain('Uso: theme');
  });

  it('cat informa arquivo inexistente e uso correto', () => {
    expect(text(run('cat /etc/passwd'))).toBe('cat: /etc/passwd: arquivo ou diretório inexistente');
    expect(text(run('cat'))).toContain('Uso: cat');
  });

  it('echo repete o texto como texto puro', () => {
    expect(run('echo <img src=x onerror=alert(1)>').lines).toEqual([
      [{ text: '<img src=x onerror=alert(1)>' }],
    ]);
  });
});

describe('easter eggs', () => {
  it.each(['sudo rm -rf /', 'vim', 'pokemon', 'manga', 'coffee', '42', 'rm -rf /'])(
    '%s responde sem nenhuma ação',
    (input) => {
      const result = run(input);
      expect(result.lines.length).toBeGreaterThan(0);
      expect(result.action).toBeUndefined();
    },
  );

  it('rm -rf / avisa que nada foi apagado', () => {
    expect(text(run('rm -rf /'))).toContain('nada foi apagado');
  });
});

describe('comandos inexistentes', () => {
  it('mostra mensagem amigável com sugestão', () => {
    const result = run('hepl');
    expect(text(result)).toContain('zsh: comando não encontrado: hepl');
    expect(text(result)).toContain('Você quis dizer help?');
    expect(result.lines.flat().some((s) => s.command === 'help')).toBe(true);
  });

  it('sem sugestão, indica o help', () => {
    expect(text(run('xyzzyx'))).toContain('Digite help');
  });

  it('propriedades de Object não são comandos', () => {
    for (const name of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
      expect(text(run(name))).toContain('comando não encontrado');
    }
  });

  it('trunca nomes muito longos', () => {
    expect(text(run('a'.repeat(100)))).toContain(`${'a'.repeat(40)}…`);
  });
});

describe('utilitários', () => {
  it('levenshtein', () => {
    expect(levenshtein('help', 'help')).toBe(0);
    expect(levenshtein('hepl', 'help')).toBe(2);
    expect(levenshtein('', 'abc')).toBe(3);
  });

  it('suggest só sugere comandos próximos', () => {
    expect(suggest('fastfech')).toBe('fastfetch');
    expect(suggest('banana')).toBeUndefined();
  });

  it('rich transforma trechos entre crases em comandos', () => {
    expect(rich('Digite `help` agora', 'muted')).toEqual([
      { text: 'Digite ', tone: 'muted' },
      { text: 'help', tone: 'green', command: 'help' },
      { text: ' agora', tone: 'muted' },
    ]);
  });
});
