# veloso-lino.dev

Site pessoal de Rafael Veloso Lino, com cara de terminal Linux. É estático,
feito com Astro, TypeScript (strict) e Tailwind CSS, e tem um terminal
interativo simulado no navegador.

## Requisitos

- Node.js **≥ 22.23.4** (recomendado: 24, ver `.nvmrc`)
- npm

## Comandos

| Comando             | O que faz                                           |
| ------------------- | --------------------------------------------------- |
| `npm ci`            | instala as dependências exatas do lockfile          |
| `npm run dev`       | servidor de desenvolvimento em `localhost:4321`     |
| `npm run build`     | gera o site estático em `dist/`                     |
| `npm run preview`   | serve o `dist/` localmente                          |
| `npm run lint`      | ESLint + verificação do Prettier                    |
| `npm run format`    | formata tudo com Prettier                           |
| `npm run typecheck` | `astro check` (Astro + TypeScript)                  |
| `npm test`          | testes (Vitest)                                     |
| `npm run check`     | lint, typecheck, testes e build, como no CI         |
| `npm run images`    | regenera `og.png`, `favicon.ico` e o ícone da Apple |

Para rodar um teste só: `npx vitest run src/utils/terminal/parser.test.ts`,
ou filtre pelo nome com `npx vitest run -t "Tab"`.

## Onde editar

| Quero mudar...                       | Arquivo                                        |
| ------------------------------------ | ---------------------------------------------- |
| campos do fastfetch, arte ASCII      | `src/config/profile.ts`                        |
| sites do `ls -la ~/projects`         | `src/config/projects.ts`                       |
| árvore de interesses                 | `src/config/interests.ts`                      |
| arquivos `.md` de cada interesse     | `src/content/interests/<categoria>/<nome>.md`  |
| `~/.bashrc` (arquivo oculto)         | `src/config/bashrc.ts`                         |
| URL, usuário/host do prompt          | `src/config/site.ts`                           |
| textos de interface (pt-BR e inglês) | `src/i18n/ui.ts`                               |
| "sobre mim" e "neurodiversidade"     | `src/content/pages/<idioma>/*.md`              |
| seção "now"                          | `src/content/now/<idioma>.md` (listas no topo) |
| comandos do terminal e easter eggs   | `src/utils/terminal/commands.ts`               |
| cores e temas                        | `src/styles/global.css`                        |

Tudo o que fica em `src/config` e `src/content` aparece tanto nas seções da
página quanto no terminal interativo.

## Estrutura

```text
src/
├── components/
│   ├── common/      janela de terminal, símbolo do infinito
│   ├── layout/      header, footer, home
│   ├── profile/     fastfetch, about/neurodiversity, interesses, now
│   ├── projects/    ls -la ~/projects
│   └── terminal/    terminal interativo (markup + controlador do DOM)
├── config/          dados pessoais centralizados
├── content/         textos em Markdown (content collections)
├── i18n/            traduções
├── layouts/         BaseLayout (head, SEO, JSON-LD)
├── pages/           /, /en/, 404, robots.txt
├── styles/          Tailwind + paleta
└── utils/           parser, comandos, completion, histórico, tema
```

## Terminal interativo

É só uma simulação no navegador: nenhum comando real é executado e não há
`eval`. Comandos: `help whoami fastfetch about neurodiversity ls cd projects
interests now clear history pwd date theme exit`, além de `cat`, `tree`, `echo`
e alguns easter eggs. Há um sistema de arquivos virtual
(`src/utils/terminal/fs.ts`), montado a partir de `src/config`: `cd` navega
dentro de `~`, `ls` aceita `-l`, `-a` e `-A`, e cada interesse tem um
`~/interests/<categoria>/<nome>/<nome>.md` (só em inglês) que o `cat` mostra. ↑/↓ navegam no histórico, Tab completa (com o campo vazio,
Tab só move o foco), Ctrl+L limpa e Ctrl+C cancela a linha. Todo o conteúdo
também existe sem JavaScript, nas seções da página.

## Publicação

O site roda em S3 + CloudFront, com a infraestrutura em Terraform (`infra/`). O CI
(`.github/workflows/ci.yml`) roda lint, typecheck, testes e build; quando ele passa na `main`, o
workflow `deploy.yml` aplica o Terraform e publica o `dist/`, autenticado na AWS por OIDC. Detalhes,
DNS e publicação manual em [`docs/deploy.md`](docs/deploy.md).

Decisões técnicas: [`docs/decisions.md`](docs/decisions.md).

## Licenças

Código do site: de Rafael Veloso Lino. A fonte JetBrains Mono está sob a SIL
Open Font License 1.1 (`src/assets/fonts/OFL.txt`).
