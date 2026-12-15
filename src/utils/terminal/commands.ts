import { bashrc } from '../../config/bashrc';
import { asciiArt, profile } from '../../config/profile';
import { site } from '../../config/site';
import {
  absolutePath,
  countTree,
  displayPath,
  home,
  isHidden,
  lookup,
  resolvePath,
  treeLines,
  type DirNode,
  type FileNode,
  type FsNode,
  type LinkNode,
  type Path,
} from './fs';
import { markdownToLines } from './markdown';
import type { CommandContext, CommandResult, Line, NowItem, ParsedCommand, Segment } from './types';

type Run = (args: string[], ctx: CommandContext) => CommandResult;

interface CommandDefinition {
  run: Run;
  /** Easter eggs e utilitários fora do `help`. */
  hidden?: boolean;
  /** Argumentos fixos sugeridos pelo Tab. */
  args?: readonly string[];
  /** O Tab também completa caminhos: todos ou só diretórios. */
  paths?: 'all' | 'dirs';
}

const PALETTE = ['green', 'blue', 'purple', 'yellow'] as const;
const LS_FLAGS = 'alAh';

const out = (...lines: Line[]): CommandResult => ({ lines });
const fail = (text: string): CommandResult => out([{ text, tone: 'error' }]);
const blank: Line = [];

/**
 * Transforma texto com trechos entre crases em segmentos; cada trecho vira um
 * comando clicável (ex.: "Digite `help`").
 */
export function rich(text: string, tone?: Segment['tone']): Line {
  return text
    .split('`')
    .map((part, i): Segment =>
      i % 2 === 1
        ? { text: part, tone: 'green', command: part }
        : { text: part, ...(tone ? { tone } : {}) },
    )
    .filter((segment) => segment.text !== '');
}

const paragraphs = (texts: readonly string[]): Line[] =>
  texts.flatMap((text, i) => (i === 0 ? [[{ text }]] : [blank, [{ text }]]));

function fastfetch(ctx: CommandContext): CommandResult {
  const title = `${site.user}@${site.host}`;
  const width = Math.max(...profile.fields.map((f) => f.label[ctx.locale].length)) + 2;
  return out(
    ...asciiArt.split('\n').map((row): Line => [{ text: row, tone: 'purple', decorative: true }]),
    blank,
    [
      { text: site.user, tone: 'green', bold: true },
      { text: '@' },
      { text: site.host, tone: 'blue', bold: true },
    ],
    [{ text: '─'.repeat(title.length), tone: 'muted' }],
    ...profile.fields.map((field): Line => [
      { text: `${field.label[ctx.locale]}:`.padEnd(width), tone: 'blue', bold: true },
      { text: field.value[ctx.locale] + (field.infinity ? ' ∞' : '') },
    ]),
    blank,
    [...PALETTE, ...PALETTE].map((tone): Segment => ({ text: '● ', tone, decorative: true })),
  );
}

const nowItem = (item: NowItem): Segment =>
  typeof item === 'string' ? { text: item } : { text: item.text, href: item.href };

function nowLines(ctx: CommandContext): Line[] {
  const { now } = ctx.content;
  const fields = (['studying', 'reading', 'playing', 'projects'] as const).filter(
    (key) => now[key].length > 0,
  );
  if (fields.length === 0) return [rich(ctx.t.terminal.nowEmpty, 'muted')];
  return [
    ...fields.flatMap((key): Line[] => [
      [{ text: `${ctx.t.now[key]}:`, tone: 'yellow', bold: true }],
      ...now[key].map((item): Line => [{ text: '  • ', tone: 'muted' }, nowItem(item)]),
    ]),
    ...(now.updated
      ? [blank, [{ text: `${ctx.t.now.updated} ${now.updated}`, tone: 'muted' as const }]]
      : []),
  ];
}

function neurodiversityLines(ctx: CommandContext): Line[] {
  return [
    [
      { text: '∞ ', tone: 'purple', bold: true },
      { text: ctx.t.sections.neurodiversity, bold: true },
    ],
    blank,
    ...paragraphs(ctx.content.neurodiversity),
  ];
}

/** `.bashrc` com um realce de sintaxe simples. */
function bashrcLines(): Line[] {
  return bashrc.split('\n').map((row): Line => {
    if (row === '') return [];
    if (row.startsWith('#')) return [{ text: row, tone: 'muted' }];
    const [, keyword = '', name = '', value = ''] = /^(\w+) (\w+)=(.*)$/.exec(row) ?? [];
    if (!keyword) return [{ text: row }];
    return [
      { text: `${keyword} `, tone: 'purple' },
      { text: name, tone: 'blue' },
      { text: '=' },
      { text: value, tone: 'green' },
    ];
  });
}

/** Conteúdo de um arquivo do sistema virtual; `undefined` se o texto não existir. */
function readFile(file: FileNode, ctx: CommandContext): Line[] | undefined {
  switch (file.source) {
    case 'about.md':
      return paragraphs(ctx.content.about);
    case 'neurodiversity.md':
      return neurodiversityLines(ctx);
    case 'now.md':
      return nowLines(ctx);
    case '.bashrc':
      return bashrcLines();
    default: {
      const markdown = ctx.content.interests[file.source];
      return markdown === undefined ? undefined : markdownToLines(markdown);
    }
  }
}

type Located = { path: string[]; node: FsNode } | { error: string };

/** Resolve o caminho digitado ou devolve a mensagem de erro do comando. */
function locate(command: string, input: string, ctx: CommandContext): Located {
  const path = resolvePath(ctx.cwd, input);
  if (path === 'outside')
    return { error: ctx.t.terminal.permissionDenied(command, truncate(input)) };
  const node = lookup(path);
  return node ? { path, node } : { error: ctx.t.terminal.noSuchFile(command, truncate(input)) };
}

/** Projetos levam a outro site: em vez de entrar, mostra o link. */
const externalLines = (link: LinkNode, ctx: CommandContext): Line[] => [
  [{ text: ctx.t.terminal.external(link.name), tone: 'muted' }],
  [{ text: link.project.url, tone: link.project.tone, href: link.project.url }],
];

interface Entry {
  name: string;
  node: FsNode;
  /** Ausente para `..` na home, que fica fora do alcance. */
  path?: Path;
}

function permissions(node: FsNode): string {
  if (node.kind === 'file') return '-rw-r--r--';
  if (node.kind === 'link' && node.project.symlink) return 'lrwxrwxrwx';
  return 'drwxr-xr-x';
}

/** Nome clicável: diretório lista, arquivo abre, projeto leva ao site. */
function entrySegment(entry: Entry, long: boolean): Segment {
  const { node, path, name } = entry;
  if (node.kind === 'link') {
    const { project } = node;
    const text = project.symlink ? (long ? `${name} -> ${project.host}` : name) : `${name}/`;
    return { text, tone: project.tone, bold: true, href: project.url };
  }
  const dots = name === '.' || name === '..';
  const command = path && `${node.kind === 'dir' ? 'ls' : 'cat'} ${displayPath(path)}`;
  return {
    text: node.kind === 'dir' && !dots ? `${name}/` : name,
    ...(node.kind === 'dir' ? { tone: node.tone ?? 'blue', bold: true } : {}),
    ...(command ? { command } : {}),
  };
}

function entryNote(node: FsNode, ctx: CommandContext): Segment[] {
  if (node.kind === 'link') {
    const { title, description } = node.project;
    return [{ text: `  ${title[ctx.locale]} — ${description[ctx.locale]}`, tone: 'muted' }];
  }
  if (node.kind === 'dir' && node.note) {
    return [{ text: `  # ${node.note[ctx.locale]}`, tone: 'muted' }];
  }
  return [];
}

function listEntries(entries: Entry[], long: boolean, ctx: CommandContext): Line[] {
  if (!long) {
    return [entries.flatMap((entry): Segment[] => [entrySegment(entry, false), { text: '  ' }])];
  }
  return [
    [{ text: `${ctx.t.projects.total} ${entries.length}`, tone: 'muted' }],
    ...entries.map((entry): Line => [
      { text: `${permissions(entry.node)} `, tone: 'muted' },
      entrySegment(entry, true),
      ...entryNote(entry.node, ctx),
    ]),
  ];
}

interface LsOptions {
  long: boolean;
  /** `-a`: inclui `.`, `..` e ocultos. */
  all: boolean;
  /** `-A`: inclui ocultos, sem `.` e `..`. */
  almostAll: boolean;
}

function dirEntries(dir: DirNode, path: Path, options: LsOptions): Entry[] {
  const parentPath = path.slice(0, -1);
  const dots: Entry[] = options.all
    ? [
        { name: '.', node: dir, path },
        {
          name: '..',
          node: lookup(parentPath) ?? dir,
          ...(path.length > 0 ? { path: parentPath } : {}),
        },
      ]
    : [];
  const showHidden = options.all || options.almostAll;
  return [
    ...dots,
    ...dir.children
      .filter((child) => showHidden || !isHidden(child))
      .map((child): Entry => ({ name: child.name, node: child, path: [...path, child.name] })),
  ];
}

function ls(args: string[], ctx: CommandContext): CommandResult {
  const flags = new Set<string>();
  const targets: string[] = [];
  for (const arg of args) {
    if (arg === '--all') flags.add('a');
    else if (arg.startsWith('-') && arg.length > 1) {
      for (const flag of arg.slice(1)) {
        if (!LS_FLAGS.includes(flag)) {
          return out(
            [{ text: ctx.t.terminal.invalidOption('ls', flag), tone: 'error' }],
            rich(ctx.t.terminal.lsUsage, 'muted'),
          );
        }
        flags.add(flag);
      }
    } else targets.push(arg);
  }
  const options: LsOptions = {
    long: flags.has('l'),
    all: flags.has('a'),
    almostAll: flags.has('A'),
  };
  if (targets.length === 0) targets.push('.');

  const lines = targets.flatMap((target, i): Line[] => {
    const located = locate('ls', target, ctx);
    if ('error' in located) return [[{ text: located.error, tone: 'error' }]];
    const { node, path } = located;
    const header: Line[] =
      targets.length > 1 ? [...(i > 0 ? [blank] : []), [{ text: `${target}:`, bold: true }]] : [];
    const body =
      node.kind === 'dir'
        ? listEntries(dirEntries(node, path, options), options.long, ctx)
        : listEntries([{ name: target, node, path }], options.long, ctx);
    const atHome = node === home && targets.length === 1 && !options.long;
    return [...header, ...body, ...(atHome ? [rich(ctx.t.terminal.lsHint, 'muted')] : [])];
  });
  return out(...lines);
}

function tree(args: string[], ctx: CommandContext): CommandResult {
  const target = args.find((arg) => !arg.startsWith('-')) ?? '.';
  const located = locate('tree', target, ctx);
  if ('error' in located) return fail(located.error);
  const { node, path } = located;
  if (node.kind !== 'dir') return fail(ctx.t.terminal.notDirectory('tree', truncate(target)));
  const { dirs, files } = countTree(node);
  return out(
    [{ text: target, tone: 'blue', bold: true }],
    ...treeLines(node, path).map((line): Line => [
      { text: line.prefix, tone: 'muted' },
      entrySegment({ name: line.node.name, node: line.node, path: line.path }, false),
      ...(line.node.kind === 'dir' ? entryNote(line.node, ctx) : []),
    ]),
    blank,
    [{ text: ctx.t.interests.summary(dirs, files), tone: 'muted' }],
  );
}

function cd(args: string[], ctx: CommandContext): CommandResult {
  const [target = '~'] = args;
  const located = locate('cd', target, ctx);
  if ('error' in located) return fail(located.error);
  const { node, path } = located;
  if (node.kind === 'link') return out(...externalLines(node, ctx));
  if (node.kind === 'file') return fail(ctx.t.terminal.notDirectory('cd', truncate(target)));
  return { lines: [], action: { type: 'cd', cwd: path } };
}

function cat(args: string[], ctx: CommandContext): CommandResult {
  const [target] = args;
  if (target === undefined) return fail(ctx.t.terminal.catUsage);
  const located = locate('cat', target, ctx);
  if ('error' in located) return fail(located.error);
  const { node } = located;
  if (node.kind === 'link') return out(...externalLines(node, ctx));
  if (node.kind === 'dir') return fail(ctx.t.terminal.isDirectory('cat', truncate(target)));
  const lines = readFile(node, ctx);
  return lines ? out(...lines) : fail(ctx.t.terminal.noSuchFile('cat', truncate(target)));
}

const egg =
  (key: keyof CommandContext['t']['terminal']['eggs']): Run =>
  (_, ctx) =>
    out(...ctx.t.terminal.eggs[key].map((text): Line => [{ text, tone: 'yellow' }]));

/** Registro de comandos. `Map` evita colisão com propriedades de Object (ex.: `constructor`). */
export const commands = new Map<string, CommandDefinition>([
  [
    'help',
    {
      run: (_, ctx) => {
        const names = publicCommands();
        const width = Math.max(...names.map((n) => n.length)) + 2;
        return out(
          [{ text: ctx.t.terminal.helpTitle, bold: true }],
          ...names.map((name): Line => [
            { text: '  ' },
            { text: name, tone: 'green', command: name },
            { text: ' '.repeat(width - name.length) },
            {
              text: ctx.t.terminal.descriptions[name as keyof typeof ctx.t.terminal.descriptions],
              tone: 'muted',
            },
          ]),
          blank,
          [{ text: ctx.t.terminal.helpFooter, tone: 'muted' }],
        );
      },
    },
  ],
  [
    'whoami',
    {
      run: (_, ctx) =>
        out(
          [{ text: site.user, tone: 'green', bold: true }],
          [
            {
              text: ctx.t.terminal.whoami(profile.name, profile.jobTitle[ctx.locale], profile.city),
            },
          ],
        ),
    },
  ],
  ['fastfetch', { run: (_, ctx) => fastfetch(ctx) }],
  ['about', { run: (_, ctx) => out(...paragraphs(ctx.content.about)) }],
  ['neurodiversity', { run: (_, ctx) => out(...neurodiversityLines(ctx)) }],
  ['ls', { args: ['-la'], paths: 'all', run: ls }],
  ['cd', { paths: 'dirs', run: cd }],
  ['projects', { run: (_, ctx) => ls(['-la', '~/projects'], ctx) }],
  ['interests', { run: (_, ctx) => tree(['~/interests'], ctx) }],
  ['now', { run: (_, ctx) => out(...nowLines(ctx)) }],
  ['clear', { run: () => ({ lines: [], action: { type: 'clear' } }) }],
  [
    'history',
    {
      run: (_, ctx) =>
        ctx.history.length === 0
          ? out([{ text: ctx.t.terminal.historyEmpty, tone: 'muted' }])
          : out(
              ...ctx.history.map((entry, i): Line => [
                { text: String(i + 1).padStart(4) + '  ', tone: 'muted' },
                { text: entry },
              ]),
            ),
    },
  ],
  ['pwd', { run: (_, ctx) => out([{ text: absolutePath(ctx.cwd) }]) }],
  [
    'date',
    {
      run: (_, ctx) =>
        out([
          { text: ctx.now.toLocaleString(ctx.locale, { dateStyle: 'full', timeStyle: 'short' }) },
        ]),
    },
  ],
  [
    'theme',
    {
      args: ['dark', 'light'],
      run: (args, ctx) => {
        const [arg] = args;
        if (arg !== undefined && arg !== 'dark' && arg !== 'light') {
          return out([{ text: ctx.t.terminal.themeUsage, tone: 'error' }]);
        }
        const theme = arg ?? (ctx.theme === 'dark' ? 'light' : 'dark');
        return {
          lines: [[{ text: ctx.t.terminal.themeSet(theme) }]],
          action: { type: 'theme', theme },
        };
      },
    },
  ],
  [
    'exit',
    {
      run: (_, ctx) => ({
        lines: [[{ text: ctx.t.terminal.exited, tone: 'muted' }]],
        action: { type: 'exit' },
      }),
    },
  ],
  // Utilitários que não aparecem no help.
  ['cat', { hidden: true, paths: 'all', run: cat }],
  ['tree', { hidden: true, paths: 'dirs', run: tree }],
  ['echo', { hidden: true, run: (args) => out([{ text: args.join(' ') }]) }],
  // Easter eggs: respostas inofensivas, nenhuma ação real.
  ['sudo', { hidden: true, run: egg('sudo') }],
  ['vim', { hidden: true, run: egg('vim') }],
  ['vi', { hidden: true, run: egg('vim') }],
  ['nvim', { hidden: true, run: egg('vim') }],
  ['pokemon', { hidden: true, run: egg('pokemon') }],
  ['manga', { hidden: true, run: egg('manga') }],
  ['coffee', { hidden: true, run: egg('coffee') }],
  ['42', { hidden: true, run: egg('fortyTwo') }],
  ['rm', { hidden: true, run: egg('rmrf') }],
]);

/** Comandos listados no `help` e sugeridos pelo Tab, na ordem de registro. */
export function publicCommands(): string[] {
  return [...commands].filter(([, def]) => !def.hidden).map(([name]) => name);
}

/** Argumentos fixos que o Tab pode completar para um comando. */
export function argumentsFor(name: string): readonly string[] {
  return commands.get(name)?.args ?? [];
}

/** Que tipo de caminho o Tab completa para um comando, se algum. */
export function pathsFor(name: string): CommandDefinition['paths'] {
  return commands.get(name)?.paths;
}

function truncate(text: string, max = 40): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** Distância de edição, para sugerir um comando parecido. */
export function levenshtein(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(
        (previous[j] ?? 0) + 1,
        (current[j - 1] ?? 0) + 1,
        (previous[j - 1] ?? 0) + cost,
      );
    }
    previous = current;
  }
  return previous[b.length] ?? 0;
}

export function suggest(name: string): string | undefined {
  let best: { name: string; distance: number } | undefined;
  for (const candidate of publicCommands()) {
    const distance = levenshtein(name, candidate);
    if (distance <= 2 && (!best || distance < best.distance)) best = { name: candidate, distance };
  }
  return best?.name;
}

/** Executa um comando já analisado. Nunca executa código: só consulta o registro. */
export function execute(command: ParsedCommand, ctx: CommandContext): CommandResult {
  const definition = commands.get(command.name);
  if (definition) return definition.run(command.args, ctx);

  const suggestion = suggest(command.name);
  return out(
    [{ text: ctx.t.terminal.notFound(truncate(command.name)), tone: 'error' }],
    suggestion
      ? rich(ctx.t.terminal.didYouMean(suggestion), 'muted')
      : rich(ctx.t.terminal.tryHelp, 'muted'),
  );
}
