import { defaultLocale, locales, type Locale } from '../config/site';

/**
 * Todas as strings de interface. pt-BR é a referência; `en` precisa ter
 * exatamente as mesmas chaves (garantido pelo tipo `Dictionary`).
 * Textos longos (sobre, neurodiversidade, now) ficam em src/content.
 */
const ptBR = {
  meta: {
    title: 'Rafael Veloso Lino — ~/home',
    description:
      'Site pessoal de Rafael Veloso Lino: desenvolvedor de software, autista, geek e curioso por natureza. Projetos, interesses e um pouco de quem sou além do código.',
    ogLocale: 'pt_BR',
  },
  a11y: {
    skipToContent: 'Pular para o conteúdo',
    mainNav: 'Navegação principal',
    externalLink: '(abre em outro site)',
    decorative: 'Arte ASCII decorativa',
  },
  header: {
    home: 'Página inicial',
    online: 'online',
    onlineLabel: 'Sistema online',
    themeToDark: 'Mudar para o tema escuro',
    themeToLight: 'Mudar para o tema claro',
    language: 'Idioma',
    switchTo: 'Read in English',
  },
  nav: {
    about: 'sobre',
    projects: 'projetos',
    interests: 'interesses',
    now: 'agora',
    terminal: 'terminal',
  },
  sections: {
    fastfetch: 'Perfil',
    projects: 'Meu universo digital',
    about: 'Sobre mim',
    neurodiversity: 'Neurodiversidade',
    interests: 'Interesses pessoais',
    now: 'O que ando fazendo agora',
    terminal: 'Terminal interativo',
  },
  intro:
    'Olá, eu sou o Rafael. Desenvolvedor de software, autista, geek e curioso por natureza. Este é meu pequeno espaço na internet, onde reúno meus projetos, interesses e um pouco de quem sou além do código.',
  projects: {
    total: 'total',
    visit: 'Abrir',
  },
  interests: {
    summary: (dirs: number, files: number) => `${dirs} diretórios, ${files} arquivos`,
  },
  now: {
    studying: 'Estudando',
    reading: 'Lendo',
    playing: 'Jogando',
    projects: 'Projetos em andamento',
    interests: 'Interesses atuais',
    empty: 'nada por aqui ainda',
    updated: 'Atualizado em',
  },
  neurodiversity: {
    symbolLabel: 'Símbolo do infinito da neurodiversidade',
  },
  footer: {
    echo: 'Obrigado pela visita.',
    exit: 'Processo finalizado com código 0.',
    madeBy: 'Desenvolvido por mim com Astro, TypeScript e Tailwind CSS.',
    noTrackers: 'Sem anúncios e sem rastreadores.',
    links: 'Meus sites',
  },
  terminal: {
    inputLabel: 'Comando do terminal',
    outputLabel: 'Saída do terminal',
    quickCommands: 'Comandos rápidos',
    noscript:
      'O terminal interativo precisa de JavaScript. Todo o conteúdo do site está disponível nas seções acima.',
    reopen: 'Reabrir terminal',
    hint: 'Digite um comando ou clique em um dos atalhos abaixo. Tab completa, ↑ e ↓ navegam no histórico.',
    welcome: 'Bem-vindo(a) ao meu terminal. Digite `help` para ver os comandos.',
    notFound: (cmd: string) => `zsh: comando não encontrado: ${cmd}`,
    didYouMean: (cmd: string) => `Você quis dizer \`${cmd}\`?`,
    tryHelp: 'Digite `help` para ver os comandos disponíveis.',
    helpTitle: 'Comandos disponíveis:',
    helpFooter: 'Psst: há alguns comandos escondidos por aí.',
    exited: 'Sessão encerrada. Até logo!',
    themeSet: (theme: string) => `Tema alterado para: ${theme}`,
    themeUsage: 'Uso: theme [dark|light]',
    historyEmpty: 'Nenhum comando no histórico ainda.',
    lsHint: 'Dica: `cat about.md`, `projects` ou `interests`.',
    catUsage: 'Uso: cat <arquivo>',
    noSuchFile: (file: string) => `cat: ${file}: arquivo ou diretório inexistente`,
    nowEmpty: 'Ainda não escrevi nada aqui. Volte em breve (ou veja o blog enquanto isso).',
    whoami: (name: string, job: string, city: string) => `${name} — ${job} em ${city}.`,
    descriptions: {
      help: 'lista os comandos disponíveis',
      whoami: 'quem sou eu, em uma linha',
      fastfetch: 'exibe meu perfil',
      about: 'mostra a seção sobre mim',
      neurodiversity: 'sobre ser autista',
      ls: 'lista o diretório atual',
      projects: 'lista meus projetos',
      interests: 'lista meus interesses',
      now: 'o que ando fazendo agora',
      clear: 'limpa o terminal',
      history: 'histórico de comandos da sessão',
      pwd: 'mostra o diretório atual',
      date: 'mostra a data atual',
      theme: 'alterna entre tema claro e escuro',
      exit: 'minimiza o terminal',
    },
    eggs: {
      sudo: [
        'rafael não está no arquivo sudoers. Este incidente será reportado.',
        '(brincadeira: aqui ninguém tem root, nem eu)',
      ],
      vim: [
        'Você entrou no vim.',
        'Boa sorte para sair. Dica: :q! (ou só continue digitando aqui, que isto não é o vim de verdade).',
      ],
      pokemon: ['Um comando selvagem apareceu!', 'Você usou TAB. É super efetivo!'],
      manga: [
        '← Este terminal se lê da direita para a esquerda.',
        'Continua no próximo capítulo...',
      ],
      coffee: ['HTTP 418: eu sou um bule de chá.', 'Café não incluso. Pode trazer o seu.'],
      fortyTwo: ['A resposta para a vida, o universo e tudo mais.', 'Falta descobrir a pergunta.'],
      rmrf: [
        'rm: recusando-se a apagar o universo inteiro.',
        'Relaxa: isto é só uma simulação e nada foi apagado.',
      ],
    },
  },
  notFound: {
    title: '404 — arquivo não encontrado',
    message: 'zsh: arquivo ou diretório inexistente',
    back: 'Voltar para ~',
  },
};

export type Dictionary = typeof ptBR;

const en: Dictionary = {
  meta: {
    title: 'Rafael Veloso Lino — ~/home',
    description:
      'Personal site of Rafael Veloso Lino: software developer, autistic, geek and curious by nature. Projects, interests and a bit of who I am beyond code.',
    ogLocale: 'en_US',
  },
  a11y: {
    skipToContent: 'Skip to content',
    mainNav: 'Main navigation',
    externalLink: '(opens another site)',
    decorative: 'Decorative ASCII art',
  },
  header: {
    home: 'Home page',
    online: 'online',
    onlineLabel: 'System online',
    themeToDark: 'Switch to dark theme',
    themeToLight: 'Switch to light theme',
    language: 'Language',
    switchTo: 'Ler em português',
  },
  nav: {
    about: 'about',
    projects: 'projects',
    interests: 'interests',
    now: 'now',
    terminal: 'terminal',
  },
  sections: {
    fastfetch: 'Profile',
    projects: 'My digital universe',
    about: 'About me',
    neurodiversity: 'Neurodiversity',
    interests: 'Personal interests',
    now: 'What I am up to now',
    terminal: 'Interactive terminal',
  },
  intro:
    "Hi, I'm Rafael. Software developer, autistic, geek and curious by nature. This is my small corner of the internet, where I gather my projects, interests and a bit of who I am beyond code.",
  projects: {
    total: 'total',
    visit: 'Open',
  },
  interests: {
    summary: (dirs: number, files: number) => `${dirs} directories, ${files} files`,
  },
  now: {
    studying: 'Studying',
    reading: 'Reading',
    playing: 'Playing',
    projects: 'Ongoing projects',
    interests: 'Current interests',
    empty: 'nothing here yet',
    updated: 'Updated on',
  },
  neurodiversity: {
    symbolLabel: 'Neurodiversity infinity symbol',
  },
  footer: {
    echo: 'Thanks for visiting.',
    exit: 'Process exited with code 0.',
    madeBy: 'Built by me with Astro, TypeScript and Tailwind CSS.',
    noTrackers: 'No ads and no trackers.',
    links: 'My sites',
  },
  terminal: {
    inputLabel: 'Terminal command',
    outputLabel: 'Terminal output',
    quickCommands: 'Quick commands',
    noscript:
      'The interactive terminal needs JavaScript. All of the site content is available in the sections above.',
    reopen: 'Reopen terminal',
    hint: 'Type a command or click one of the shortcuts below. Tab completes, ↑ and ↓ browse history.',
    welcome: 'Welcome to my terminal. Type `help` to see the commands.',
    notFound: (cmd: string) => `zsh: command not found: ${cmd}`,
    didYouMean: (cmd: string) => `Did you mean \`${cmd}\`?`,
    tryHelp: 'Type `help` to see the available commands.',
    helpTitle: 'Available commands:',
    helpFooter: 'Psst: there are a few hidden commands around.',
    exited: 'Session closed. See you!',
    themeSet: (theme: string) => `Theme set to: ${theme}`,
    themeUsage: 'Usage: theme [dark|light]',
    historyEmpty: 'No commands in history yet.',
    lsHint: 'Tip: `cat about.md`, `projects` or `interests`.',
    catUsage: 'Usage: cat <file>',
    noSuchFile: (file: string) => `cat: ${file}: no such file or directory`,
    nowEmpty: "I haven't written anything here yet. Come back soon (or check the blog meanwhile).",
    whoami: (name: string, job: string, city: string) => `${name} — ${job} in ${city}.`,
    descriptions: {
      help: 'list the available commands',
      whoami: 'who I am, in one line',
      fastfetch: 'show my profile',
      about: 'show the about section',
      neurodiversity: 'on being autistic',
      ls: 'list the current directory',
      projects: 'list my projects',
      interests: 'list my interests',
      now: 'what I am up to now',
      clear: 'clear the terminal',
      history: 'session command history',
      pwd: 'print the current directory',
      date: 'print the current date',
      theme: 'toggle light and dark theme',
      exit: 'minimize the terminal',
    },
    eggs: {
      sudo: [
        'rafael is not in the sudoers file. This incident will be reported.',
        '(just kidding: nobody has root here, not even me)',
      ],
      vim: [
        'You have entered vim.',
        "Good luck getting out. Hint: :q! (or just keep typing here, this isn't real vim).",
      ],
      pokemon: ['A wild command appeared!', "You used TAB. It's super effective!"],
      manga: ['← This terminal reads right to left.', 'To be continued in the next chapter...'],
      coffee: ["HTTP 418: I'm a teapot.", 'Coffee not included. Feel free to bring your own.'],
      fortyTwo: [
        'The answer to life, the universe and everything.',
        'Still working on the question.',
      ],
      rmrf: [
        'rm: refusing to delete the entire universe.',
        'Relax: this is only a simulation and nothing was deleted.',
      ],
    },
  },
  notFound: {
    title: '404 — file not found',
    message: 'zsh: no such file or directory',
    back: 'Back to ~',
  },
};

const dictionaries: Record<Locale, Dictionary> = { 'pt-BR': ptBR, en };

export function useTranslations(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export function isLocale(value: string | undefined): value is Locale {
  return (locales as readonly string[]).includes(value ?? '');
}

/** Caminho da home de cada idioma (pt-BR sem prefixo). */
export function homePath(locale: Locale): string {
  return locale === defaultLocale ? '/' : `/${locale}/`;
}
