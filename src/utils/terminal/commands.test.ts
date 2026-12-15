import { describe, expect, it } from 'vitest';
import { projects } from '../../config/projects';
import { site, type Locale } from '../../config/site';
import { useTranslations } from '../../i18n/ui';
import { interestSources } from './fs';
import { commands, execute, levenshtein, publicCommands, rich, suggest } from './commands';
import { parse } from './parser';
import type { CommandContext, CommandResult, TerminalContent } from './types';

const content: TerminalContent = {
  about: ['Primeiro parágrafo.', 'Segundo parágrafo.'],
  neurodiversity: ['Sou autista.'],
  now: { studying: [], reading: [], playing: [], projects: [] },
  interests: Object.fromEntries(interestSources().map((id) => [id, `# ${id}\n\n- item`])),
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
    cwd: [],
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
      'cd',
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
    expect(commandsInLs).toEqual(
      expect.arrayContaining(['ls ~/projects', 'ls ~/interests', 'cat ~/about.md']),
    );
    expect(text(run('ls'))).not.toContain('.bashrc');
  });

  it('ls -a mostra ocultos, . e ..; -A mostra ocultos sem . e ..', () => {
    expect(text(run('ls -a'))).toMatch(/^\. {2}\.\. {2}projects\//);
    expect(text(run('ls -a'))).toContain('.bashrc');
    expect(text(run('ls -A'))).toContain('.bashrc');
    expect(text(run('ls -A'))).not.toMatch(/^\. /);
  });

  it('ls -l e -la usam o formato longo', () => {
    const output = text(run('ls -la'));
    expect(output).toContain('total 8');
    expect(output).toContain('drwxr-xr-x interests/');
    expect(output).toContain('-rw-r--r-- .bashrc');
    expect(text(run('ls -l -a'))).toBe(output);
    expect(text(run('ls --all'))).toBe(text(run('ls -a')));
  });

  it('ls rejeita opções desconhecidas', () => {
    expect(text(run('ls -z'))).toContain("ls: opção inválida -- 'z'");
  });

  it('ls de um caminho inexistente ou fora da home', () => {
    expect(text(run('ls nada'))).toBe('ls: nada: arquivo ou diretório inexistente');
    expect(text(run('ls /etc'))).toBe('ls: /etc: permissão negada');
    expect(text(run('ls ..'))).toBe('ls: ..: permissão negada');
  });

  it('ls aceita caminhos relativos ao diretório atual', () => {
    const ctx = context({ cwd: ['interests', 'geek'] });
    expect(text(run('ls', ctx))).toContain('manga/');
    expect(text(run('ls manga', ctx))).toBe('manga.md  ');
    expect(text(run('ls ../music', ctx))).toBe('rock/  ');
    expect(text(run('ls ~/interests/music/', ctx))).toBe('rock/  ');
    expect(text(run('ls /home/rafael/interests/music', ctx))).toBe('rock/  ');
  });

  it('ls ~/projects equivale a projects', () => {
    expect(text(run('ls -la ~/projects'))).toBe(text(run('projects')));
    expect(text(run('tree ~/interests'))).toBe(text(run('interests')));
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
    expect(output).toContain('│   └── artificial-intelligence/');
    expect(output).toContain('│       └── artificial-intelligence.md');
    expect(output).toContain('└── music/');
    expect(output).toContain('    └── rock/');
    expect(output).toContain('        └── rock.md');
    expect(output).toContain('15 diretórios, 11 arquivos');
  });

  it('tree aceita o diretório atual e recusa arquivos', () => {
    expect(text(run('tree', context({ cwd: ['interests', 'music'] })))).toContain('└── rock.md');
    expect(text(run('tree about.md'))).toBe('tree: about.md: não é um diretório');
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
    expect(text(run('pwd', context({ cwd: ['interests', 'geek'] })))).toBe(
      '/home/rafael/interests/geek',
    );
  });

  it('cd muda de diretório sem imprimir nada', () => {
    expect(run('cd interests')).toEqual({ lines: [], action: { type: 'cd', cwd: ['interests'] } });
    expect(run('cd ~/interests/geek/').action).toEqual({
      type: 'cd',
      cwd: ['interests', 'geek'],
    });
    const ctx = context({ cwd: ['interests', 'geek'] });
    expect(run('cd ..', ctx).action).toEqual({ type: 'cd', cwd: ['interests'] });
    expect(run('cd', ctx).action).toEqual({ type: 'cd', cwd: [] });
    expect(run('cd ~', ctx).action).toEqual({ type: 'cd', cwd: [] });
  });

  it('cd informa erros e não entra em arquivos nem fora da home', () => {
    expect(text(run('cd nada'))).toBe('cd: nada: arquivo ou diretório inexistente');
    expect(text(run('cd about.md'))).toBe('cd: about.md: não é um diretório');
    expect(text(run('cd /'))).toBe('cd: /: permissão negada');
    expect(run('cd /').action).toBeUndefined();
  });

  it('cd e cat em um projeto mostram o link externo', () => {
    const result = run('cd projects/blog');
    expect(result.action).toBeUndefined();
    expect(result.lines.flat().some((s) => s.href === 'https://blog.veloso-lino.dev/')).toBe(true);
    expect(text(run('cat ~/projects/linkedin'))).toContain('linkedin fica em outro site');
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
    expect(text(run('cat nada.md'))).toBe('cat: nada.md: arquivo ou diretório inexistente');
    expect(text(run('cat /etc/passwd'))).toBe('cat: /etc/passwd: permissão negada');
    expect(text(run('cat interests'))).toBe('cat: interests: é um diretório');
    expect(text(run('cat'))).toContain('Uso: cat');
  });

  it('cat lê os arquivos de interesse a partir de qualquer diretório', () => {
    expect(text(run('cat interests/geek/manga/manga.md'))).toBe('geek/manga\n\n  • item');
    const ctx = context({ cwd: ['interests', 'geek', 'manga'] });
    expect(text(run('cat manga.md', ctx))).toBe('geek/manga\n\n  • item');
    expect(text(run('cat ../../../about.md', ctx))).toBe(text(run('about')));
  });

  it('cat .bashrc mostra o arquivo oculto', () => {
    const output = text(run('cat .bashrc'));
    expect(output).toContain('export SHELL="fish"');
    expect(output).toContain('# Geek by choice.');
    expect(output).toContain('alias optimization="there must be a better way"');
  });

  it('now mostra itens com link', () => {
    const ctx = context({
      content: {
        ...content,
        now: { ...content.now, projects: [{ text: 'Plutus', href: 'https://plutus.example/' }] },
      },
    });
    const segments = run('now', ctx).lines.flat();
    expect(segments).toContainEqual({ text: 'Plutus', href: 'https://plutus.example/' });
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

  it('sudo responde que você não está no sudoers', () => {
    expect(text(run('sudo su', context({}, 'en')))).toBe(
      "Nice try. You're not in the sudoers file.",
    );
  });
});

describe('comandos inexistentes', () => {
  it('mostra mensagem amigável com sugestão', () => {
    const result = run('hepl');
    expect(text(result)).toContain('fish: comando desconhecido: hepl');
    expect(text(result)).toContain('Você quis dizer help?');
    expect(result.lines.flat().some((s) => s.command === 'help')).toBe(true);
  });

  it('sem sugestão, indica o help', () => {
    expect(text(run('xyzzyx'))).toContain('Digite help');
  });

  it('propriedades de Object não são comandos', () => {
    for (const name of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) {
      expect(text(run(name))).toContain('comando desconhecido');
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
