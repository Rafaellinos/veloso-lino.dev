# Fontes

`JetBrainsMono-*.subset.woff2` são subconjuntos da JetBrains Mono v2.304
(https://github.com/JetBrains/JetBrainsMono), licenciada sob a SIL Open Font
License 1.1 (`OFL.txt`).

O subconjunto mantém Latin-1, pontuação, setas, símbolos matemáticos (∞),
box drawing (`─├└│`) e formas geométricas (`●`), sem ligaduras. Para
regenerar com o [fontTools](https://github.com/fonttools/fonttools):

```sh
pyftsubset JetBrainsMono-Regular.woff2 \
  --unicodes="U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-21FF,U+2200-22FF,U+2300-23FF,U+2500-25FF,U+2700-27BF" \
  --layout-features='kern,mark,mkmk,ccmp,locl' --desubroutinize \
  --flavor=woff2 --output-file=JetBrainsMono-Regular.subset.woff2
```
