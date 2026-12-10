# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

The site is implemented: Astro 7 static site for `https://veloso-lino.dev`. The original spec, `instrucoes.md` (Portuguese), is gitignored and kept only locally. If it exists, it is the source of truth. `README.md` explains where to edit things. `docs/decisions.md` records the non-obvious choices (Astro 7 / Node, TS 6, the font subset). `docs/deploy.md` documents S3, CloudFront and OIDC.

## Commands

Requires Node >= 22.23.4 (Astro 7 refuses older versions). `.nvmrc` pins 24.

- `npm run dev`, `npm run build` (output in `dist/`), `npm run preview`
- `npm run lint`: ESLint, then `prettier --check`. `npm run format` fixes formatting.
- `npm run typecheck`: `astro check`
- `npm test`: Vitest. Single file: `npx vitest run src/utils/terminal/parser.test.ts`. By name: `npx vitest run -t "Tab"`.
- `npm run check`: everything the CI runs
- `npm run images`: regenerates `public/og.png`, `favicon.ico` and `apple-touch-icon.png` with sharp

TypeScript must stay below 6.1, because `typescript-eslint` and `@astrojs/check` peer-limit it. `eslint-plugin-jsx-a11y` is not used, because it does not support ESLint 10.

## What the site is

A personal site, **not** a professional portfolio. It is a hub for Rafael's identity and his other sites (blog, yasmin, plutus, LinkedIn; the URLs are in the spec). The visual language is a modern Linux terminal (Fastfetch, Zsh/Starship, Tokyo Night, Catppuccin, GitHub Dark), with the colour palette given in the spec. Each homepage section looks like a command being run (`fastfetch`, `ls -la ~/projects`, `cat about.md`, `cat neurodiversity.md`, `tree ~/interests`, `cat now.md`), and the footer looks like a session ending.

## Stack and hard constraints

- Astro (static output only), strict TypeScript, Tailwind CSS, Lucide icons, JetBrains Mono **self-hosted**.
- No backend, database, auth, SSR, required external services, or client-side frameworks such as React without a technical reason. Use browser JS only for interactivity.
- Hosting: S3 + CloudFront, managed by Terraform in `infra/` (state in S3, see `infra/backend.hcl`; `infra/bootstrap/` holds the state bucket and the GitHub OIDC deploy role). `ci.yml` runs lint, typecheck, tests and build; `deploy.yml` runs after CI succeeds on `main`, applies Terraform and runs `infra/publish.sh`. The ACM certificate is shared with other sites and only read as a data source. The repo is public: never print resource IDs, ARNs or the account ID in CI logs, and never commit them outside Terraform config. **Never apply Terraform, change AWS resources or deploy without explicit authorization.**
- ESLint + Prettier, a committed lockfile, unit tests for the terminal parser and commands, and tests for critical UI behaviour.

## Architecture

- `src/config/` (`profile.ts`, `projects.ts`, `interests.ts`, `site.ts`): all personal data in one place. Both the static sections and the interactive terminal read from it, so nothing is duplicated.
- `src/i18n/`: pt-BR is the default and English is supported. No hardcoded UI strings in components.
- `src/content/`: Markdown or Content Collections for content that will grow (about, now, interests).
- `src/components/{terminal,layout,profile,projects,common}`, plus `layouts/`, `pages/`, `styles/`, `utils/`. The spec allows adapting this layout, but avoid premature abstraction (KISS/DRY/YAGNI).

### Interactive terminal

The terminal is a pure client-side simulation. The logic lives in `src/utils/terminal/` (parser, a `Map` registry in `commands.ts`, completion, history) and never touches the DOM. `src/components/terminal/controller.ts` binds it to the `data-terminal-*` markup in `InteractiveTerminal.astro`, and its jsdom test mirrors that markup. Output is rendered only through `textContent`. Long Markdown texts reach the terminal as JSON embedded at build time. Commands: `help whoami fastfetch about neurodiversity ls projects interests now clear history pwd date theme exit`, plus discreet easter eggs (`sudo`, `vim`, `pokemon`, `manga`, `coffee`, `42`, `rm -rf /`). It supports arrow-key history, Tab completion, clickable commands, mobile use, and full keyboard access. **Never use `eval` or execute anything real.** All main content must stay reachable without the terminal and without JS.

## Content rules

- Do not invent personal facts, current activities ("now"), or traits of Rafael's autism. Leave optional fields empty when no information was given.
- Present autism naturally: not infantilizing, not clinical. Include the neurodiversity infinity symbol.
- No copyrighted images. Manga, anime and game references stay subtle.
- Don't expose Plutus or financial data, or sensitive personal data.
- Write the about text in the first person, in a natural voice, with no LinkedIn-style clichés.
- The footer may say "no ads or trackers" only while that is actually true.

## Design, accessibility and performance

- Dark theme by default, with a light/dark toggle. No neon-hacker look, Matrix or glitch effects, scanlines, or constant animation.
- WCAG 2.2 AA: visible focus, `prefers-reduced-motion`, nothing that flashes, decorative ASCII art hidden from assistive technology (`aria-hidden`), and no horizontal page scroll on mobile.
- SEO: meta, Open Graph, Twitter cards, canonical, sitemap, robots.txt, a custom favicon, and Schema.org `Person`.
- The target is Lighthouse >95 in all categories. Never claim it was reached without running the measurement.
