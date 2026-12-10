// Gera public/og.png, public/apple-touch-icon.png e public/favicon.ico a partir de SVG.
// Uso: node scripts/generate-images.mjs (as imagens geradas são versionadas).
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const root = new URL('../', import.meta.url);
const favicon = await readFile(new URL('public/favicon.svg', root));

const og = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#79C0FF"/><stop offset=".5" stop-color="#D2A8FF"/><stop offset="1" stop-color="#7EE787"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#0D1117"/>
  <rect x="60" y="60" width="1080" height="510" rx="24" fill="#161B22" stroke="#30363D" stroke-width="3"/>
  <line x1="60" y1="120" x2="1140" y2="120" stroke="#30363D" stroke-width="3"/>
  <circle cx="105" cy="90" r="9" fill="#30363D"/><circle cx="135" cy="90" r="9" fill="#30363D"/><circle cx="165" cy="90" r="9" fill="#30363D"/>
  <g font-family="JetBrains Mono, DejaVu Sans Mono, monospace" font-size="34">
    <text x="110" y="200"><tspan fill="#7EE787" font-weight="bold">rafael@veloso-lino</tspan><tspan fill="#E6EDF3">:</tspan><tspan fill="#79C0FF">~</tspan><tspan fill="#E6EDF3">$ fastfetch</tspan></text>
    <text x="110" y="300" fill="#E6EDF3" font-size="64" font-weight="bold">Rafael Veloso Lino</text>
    <text x="110" y="370" fill="#8B949E">Software developer · São Paulo, Brazil</text>
    <text x="110" y="420" fill="#8B949E">Linux · Zsh · Autistic ∞ · Always learning</text>
    <text x="110" y="500" fill="#79C0FF">veloso-lino.dev</text>
  </g>
  <path transform="translate(880 410) scale(3)" d="M32 32c-5-8-11-11-16.5-11C9.5 21 5.5 26 5.5 32s4 11 10 11C21 43 27 40 32 32c5-8 11-11 16.5-11 6 0 10 5 10 11s-4 11-10 11C43 43 37 40 32 32Z" fill="none" stroke="url(#g)" stroke-width="4" stroke-linecap="round"/>
</svg>`;

await sharp(Buffer.from(og))
  .png({ compressionLevel: 9 })
  .toFile(new URL('public/og.png', root).pathname);
await sharp(favicon)
  .resize(180, 180)
  .png()
  .toFile(new URL('public/apple-touch-icon.png', root).pathname);

// favicon.ico com um PNG 32x32 embutido (formato ICO aceita PNG).
const png = await sharp(favicon).resize(32, 32).png().toBuffer();
const header = Buffer.alloc(22);
header.writeUInt16LE(0, 0); // reservado
header.writeUInt16LE(1, 2); // tipo: ícone
header.writeUInt16LE(1, 4); // 1 imagem
header.writeUInt8(32, 6); // largura
header.writeUInt8(32, 7); // altura
header.writeUInt16LE(1, 10); // planos
header.writeUInt16LE(32, 12); // bits por pixel
header.writeUInt32LE(png.length, 14);
header.writeUInt32LE(22, 18); // offset
await writeFile(new URL('public/favicon.ico', root), Buffer.concat([header, png]));
console.log('Imagens geradas em public/.');
