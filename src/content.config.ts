import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** Mantém o id igual ao caminho (`pt-BR/about`), sem converter para minúsculas. */
const idFromPath = ({ entry }: { entry: string }) => entry.replace(/\.md$/, '');

/** Textos longos: `pages/<idioma>/about.md` e `pages/<idioma>/neurodiversity.md`. */
const pages = defineCollection({
  loader: glob({ base: './src/content/pages', pattern: '**/*.md', generateId: idFromPath }),
  schema: z.object({
    title: z.string(),
  }),
});

/** Item do `now`: texto simples ou link (`{ text, href }`). */
const list = z
  .array(z.union([z.string(), z.object({ text: z.string(), href: z.url() })]))
  .default([]);

/**
 * `now/<idioma>.md`: o que estou fazendo agora. Todos os campos são opcionais;
 * listas vazias aparecem como "nada por aqui ainda".
 */
const now = defineCollection({
  loader: glob({ base: './src/content/now', pattern: '*.md', generateId: idFromPath }),
  schema: z.object({
    updated: z.coerce.date().optional(),
    studying: list,
    reading: list,
    playing: list,
    projects: list,
  }),
});

/**
 * `interests/<categoria>/<item>.md`: arquivos "escondidos" que o terminal
 * mostra em `~/interests/<categoria>/<item>/<item>.md`. Cada folha de
 * src/config/interests.ts precisa do seu arquivo (verificado no build).
 */
const interests = defineCollection({
  loader: glob({ base: './src/content/interests', pattern: '**/*.md', generateId: idFromPath }),
  schema: z.object({}),
});

export const collections = { pages, now, interests };
