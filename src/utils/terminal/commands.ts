import { countTree, interests, toTreeLines } from '../../config/interests';
import { asciiArt, profile } from '../../config/profile';
import { projects } from '../../config/projects';
import { site } from '../../config/site';
import type { CommandContext, CommandResult, Line, ParsedCommand, Segment } from './types';

type Run = (args: string[], ctx: CommandContext) => CommandResult;

interface CommandDefinition {
  run: Run;
  /** Easter eggs e utilitários fora do `help`. */
  hidden?: boolean;
  /** Argumentos sugeridos pelo Tab. */
  args?: readonly string[];
}

const FILES = ['about.md', 'neurodiversity.md', 'now.md'] as const;
const DIRS = ['projects/', 'interests/'] as const;
const PALETTE = ['green', 'blue', 'purple', 'yellow'] as const;

const out = (...lines: Line[]): CommandResult => ({ lines });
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

function listProjects(ctx: CommandContext): CommandResult {
  return out(
    [{ text: `${ctx.t.projects.total} ${projects.length}`, tone: 'muted' }],
    ...projects.map((project): Line => [
      { text: project.symlink ? 'lrwxrwxrwx ' : 'drwxr-xr-x ', tone: 'muted' },
      {
        text: project.symlink ? `${project.name} -> ${project.host}` : `${project.name}/`,
        tone: project.tone,
        bold: true,
        href: project.url,
      },
      {
        text: `  ${project.title[ctx.locale]} — ${project.description[ctx.locale]}`,
        tone: 'muted',
      },
    ]),
  );
}

function listInterests(ctx: CommandContext): CommandResult {
  const { dirs, files } = countTree(interests);
  return out(
    [{ text: 'interests/', tone: 'blue', bold: true }],
    ...toTreeLines(interests).map((line): Line => [
      { text: line.prefix, tone: 'muted' },
      {
        text: line.isDir ? `${line.name}/` : line.name,
        ...(line.isDir ? { tone: line.tone ?? 'blue', bold: true } : {}),
      },
      ...(line.note ? [{ text: `  # ${line.note[ctx.locale]}`, tone: 'muted' as const }] : []),
    ]),
    blank,
    [{ text: ctx.t.interests.summary(dirs, files), tone: 'muted' }],
  );
}

function showNow(ctx: CommandContext): CommandResult {
  const { now } = ctx.content;
  const fields = (['studying', 'reading', 'playing', 'projects', 'interests'] as const).filter(
    (key) => now[key].length > 0,
  );
  if (fields.length === 0) return out(rich(ctx.t.terminal.nowEmpty, 'muted'));
  return out(
    ...fields.flatMap((key): Line[] => [
      [{ text: `${ctx.t.now[key]}:`, tone: 'yellow', bold: true }],
      ...now[key].map((item): Line => [{ text: '  • ', tone: 'muted' }, { text: item }]),
    ]),
    ...(now.updated
      ? [blank, [{ text: `${ctx.t.now.updated} ${now.updated}`, tone: 'muted' as const }]]
      : []),
  );
}

function showNeurodiversity(ctx: CommandContext): CommandResult {
  return out(
    [
      { text: '∞ ', tone: 'purple', bold: true },
      { text: ctx.t.sections.neurodiversity, bold: true },
    ],
    blank,
    ...paragraphs(ctx.content.neurodiversity),
  );
}

const FILE_COMMANDS: Record<(typeof FILES)[number], Run> = {
  'about.md': (_, ctx) => out(...paragraphs(ctx.content.about)),
  'neurodiversity.md': (_, ctx) => showNeurodiversity(ctx),
  'now.md': (_, ctx) => showNow(ctx),
};

function isFile(name: string): name is keyof typeof FILE_COMMANDS {
  return Object.hasOwn(FILE_COMMANDS, name);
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
  ['about', { run: (args, ctx) => FILE_COMMANDS['about.md'](args, ctx) }],
  ['neurodiversity', { run: (_, ctx) => showNeurodiversity(ctx) }],
  [
    'ls',
    {
      args: ['projects/', 'interests/', '-la'],
      run: (args, ctx) => {
        const target = args
          .filter((a) => !a.startsWith('-'))
          .at(-1)
          ?.replace(/^~\//, '')
          .replace(/\/$/, '');
        if (target === 'projects') return listProjects(ctx);
        if (target === 'interests') return listInterests(ctx);
        return out(
          [
            ...DIRS.flatMap((dir): Segment[] => [
              { text: dir, tone: 'blue', bold: true, command: dir.slice(0, -1) },
              { text: '  ' },
            ]),
            ...FILES.flatMap((file): Segment[] => [
              { text: file, command: `cat ${file}` },
              { text: '  ' },
            ]),
          ],
          rich(ctx.t.terminal.lsHint, 'muted'),
        );
      },
    },
  ],
  ['projects', { run: (_, ctx) => listProjects(ctx) }],
  ['interests', { run: (_, ctx) => listInterests(ctx) }],
  ['now', { run: (_, ctx) => showNow(ctx) }],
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
  ['pwd', { run: () => out([{ text: site.home }]) }],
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
  [
    'cat',
    {
      hidden: true,
      args: FILES,
      run: (args, ctx) => {
        const [file] = args;
        if (file === undefined) return out([{ text: ctx.t.terminal.catUsage, tone: 'error' }]);
        const name = file.replace(/^~\//, '');
        return isFile(name)
          ? FILE_COMMANDS[name](args, ctx)
          : out([{ text: ctx.t.terminal.noSuchFile(truncate(file)), tone: 'error' }]);
      },
    },
  ],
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

/** Argumentos que o Tab pode completar para um comando. */
export function argumentsFor(name: string): readonly string[] {
  return commands.get(name)?.args ?? [];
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
