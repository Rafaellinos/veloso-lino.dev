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

const list = z.array(z.string()).default([]);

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
    interests: list,
  }),
});

export const collections = { pages, now };
