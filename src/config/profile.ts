import type { Localized } from './site';

/**
 * Dados do perfil exibidos no `fastfetch` (seção estática e terminal).
 * Edite aqui: os dois lugares leem desta lista.
 * Não adicione nada que não seja verdadeiro.
 */
export type Tone = 'green' | 'blue' | 'purple' | 'yellow';

export interface ProfileField {
  label: Localized;
  value: Localized;
  /** Marca o campo que leva o símbolo do infinito da neurodiversidade. */
  infinity?: boolean;
}

export const profile = {
  name: 'Rafael Veloso Lino',
  givenName: 'Rafael',
  city: 'São Paulo',
  countryCode: 'BR',
  jobTitle: { 'pt-BR': 'Desenvolvedor de software', en: 'Software developer' } as Localized,
  fields: [
    {
      label: { 'pt-BR': 'Nome', en: 'Name' },
      value: { 'pt-BR': 'Rafael Veloso Lino', en: 'Rafael Veloso Lino' },
    },
    {
      label: { 'pt-BR': 'Local', en: 'Location' },
      value: { 'pt-BR': 'São Paulo, Brasil', en: 'São Paulo, Brazil' },
    },
    {
      label: { 'pt-BR': 'Ocupação', en: 'Occupation' },
      value: { 'pt-BR': 'Desenvolvedor de software', en: 'Software developer' },
    },
    { label: { 'pt-BR': 'OS', en: 'OS' }, value: { 'pt-BR': 'Linux', en: 'Linux' } },
    { label: { 'pt-BR': 'Shell', en: 'Shell' }, value: { 'pt-BR': 'fish', en: 'fish' } },
    { label: { 'pt-BR': 'DE', en: 'DE' }, value: { 'pt-BR': 'KDE Plasma', en: 'KDE Plasma' } },
    {
      label: { 'pt-BR': 'Terminal', en: 'Terminal' },
      value: { 'pt-BR': 'kitty', en: 'kitty' },
    },
    {
      label: { 'pt-BR': 'Identidade', en: 'Identity' },
      value: { 'pt-BR': 'Autista', en: 'Autistic' },
      infinity: true,
    },
    {
      label: { 'pt-BR': 'Interesses', en: 'Interests' },
      value: {
        'pt-BR': 'Tecnologia, Economia, IA',
        en: 'Technology, Economics, AI',
      },
    },
    {
      label: { 'pt-BR': 'Hobbies', en: 'Hobbies' },
      value: {
        'pt-BR': 'Mangá, Anime, Pokémon, Games',
        en: 'Manga, Anime, Pokémon, Gaming',
      },
    },
    { label: { 'pt-BR': 'Música', en: 'Music' }, value: { 'pt-BR': 'Rock', en: 'Rock' } },
    {
      label: { 'pt-BR': 'Status', en: 'Status' },
      value: { 'pt-BR': 'Sempre aprendendo', en: 'Always learning' },
    },
  ] satisfies ProfileField[],
};

/** Arte ASCII autoral: o infinito da neurodiversidade desenhado com box drawing. */
export const asciiArt = String.raw`
   ╭────╮      ╭────╮
  ╱      ╲    ╱      ╲
 │        ╲  ╱        │
 │         ╲╱         │
 │         ╱╲         │
 │        ╱  ╲        │
  ╲      ╱    ╲      ╱
   ╰────╯      ╰────╯
`.slice(1, -1);
