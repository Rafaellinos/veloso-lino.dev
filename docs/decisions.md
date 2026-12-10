# Decisões de arquitetura

Registro curto das escolhas que não são óbvias lendo o código.

## Astro 7 e Node ≥ 22.23.4 (CI em Node 24)

O Astro 6.4.8 tinha advisories críticos corrigidos apenas no 7.x, então o
projeto usa Astro 7.5. Ele exige Node `>=22.23.4`. O `.nvmrc` fixa Node 24
(LTS), usado também no CI.

`npm audit` ainda aponta 4 avisos moderados em `css-what`, via `svgo`, uma
dependência de build do Astro. Eles só afetam o processamento de SVG não
confiável durante o build, e este site não processa SVG de terceiros. Reavaliar
a cada atualização do Astro.

## TypeScript 6

O TypeScript 7 (nativo) já existe, mas `typescript-eslint` e `@astrojs/check`
ainda aceitam apenas `<6.1`. Por isso o projeto usa 6.0.x.

## Sem React nem framework client-side

Toda a página é HTML estático. Só há JS para o terminal interativo (~21 KB
sem compressão), o botão de tema e o ano do rodapé. O terminal é TypeScript
puro, montado sobre o markup gerado pelo Astro.

## Terminal: lógica pura separada do DOM

- `src/utils/terminal/` (parser, registro de comandos, completion, histórico)
  não toca no DOM e é testado em Node.
- `src/components/terminal/controller.ts` liga essa lógica ao markup de
  `InteractiveTerminal.astro` e é testado com jsdom.
- Os comandos retornam linhas de segmentos (`{ text, tone, href, command }`).
  O controlador cria elementos com `textContent`: nenhuma saída vira HTML e
  não existe `eval`. O registro é um `Map`, então nomes como `constructor` não
  resolvem para nada.
- Tab só completa quando há texto no campo. Com o campo vazio (ou Shift+Tab),
  o foco segue normalmente, e o terminal nunca prende o teclado.

## Uma fonte para os dados

- `src/config/*.ts`: perfil, projetos, interesses e dados do site.
- `src/i18n/ui.ts`: todas as strings de interface, em pt-BR e inglês.
- `src/content/`: textos longos (sobre, neurodiversidade, now) em Markdown.

As seções estáticas e o terminal leem das mesmas fontes. Os textos em Markdown
chegam ao terminal como JSON embutido na página, convertidos para texto puro
no build.

## i18n

pt-BR em `/`, inglês em `/en/` (roteamento i18n do Astro, sem prefixo para o
idioma padrão). Há uma única página 404, em português com resumo em inglês,
porque o CloudFront serve uma página de erro só.

## Tema

O escuro é o padrão, sem seguir `prefers-color-scheme`, como pede a
especificação. Um script inline no `<head>` aplica o tema salvo antes da
primeira pintura (sem flash) e marca `data-js`. Elementos que dependem de JS
usam `.js-only`, que fica escondido sem JS e não causa layout shift.

## Fonte

JetBrains Mono v2.304 oficial, em subconjunto e auto-hospedada pela Fonts API
do Astro (preload do peso 400). O Fontsource não garante os glyphs de box
drawing (`─├└│`) usados no `tree` e na arte ASCII. Detalhes em
`src/assets/fonts/README.md`.

## Acessibilidade

- Cada seção é uma `<section>` com título. O prompt visual (`rafael@...$ cmd`)
  fica `aria-hidden`, e o leitor de tela ouve só o título legível.
- Arte ASCII, barra de cores e prefixos do `tree` ficam `aria-hidden`. O
  símbolo do infinito é `role="img"` com rótulo.
- O cursor não pisca, e só há transições curtas, desligadas com
  `prefers-reduced-motion`.
- O contraste foi conferido nos dois temas: todas as cores de texto ficam em
  4,7:1 ou mais.

## Imagens

`public/og.png`, `apple-touch-icon.png` e `favicon.ico` são gerados por
`npm run images` (sharp) a partir de SVG e versionados. Não há imagens de
terceiros.
